import { NextRequest } from "next/server";
import { ProviderRegistry } from "@/lib/services/llm";
import { isRateLimited } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { decrypt } from "@/lib/security/encryption";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const reqId = `req-${Math.random().toString(36).substr(2, 9)}`;
  
  // Rate Limiting Check
  const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
  const limitCheck = isRateLimited(ip, "free");
  
  if (limitCheck.limited) {
    return Response.json(
      { 
        requestId: reqId, 
        success: false, 
        error: { 
          code: "RATE_LIMIT_EXCEEDED", 
          message: `Too many requests. Hour capacity limit is ${limitCheck.limit} requests. Retrying permitted in ${Math.ceil(limitCheck.retryAfterMs / 1000)}s.` 
        } 
      },
      { 
        status: 429,
        headers: { "Retry-After": Math.ceil(limitCheck.retryAfterMs / 1000).toString() }
      }
    );
  }

  try {
    const body = await request.json();
    const { 
      prompt, 
      userMessage,
      agentId,
      model,
      provider,
      providerId = "gemini", 
      temperature = 0.7, 
      maxTokens = 2000,
      conversationId,
      userMessageId,
      assistantMessageId
    } = body;

    const activePrompt = userMessage || prompt;
    const activeProvider = provider || providerId;
    const activeModel = model || activeProvider; // fallback to provider name if model not explicitly selected

    if (!activePrompt) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "MISSING_PROMPT", message: "Prompt instruction is required." } },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Enforce authentication
    if (!user) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Operator session required." } },
        { status: 401 }
      );
    }

    // Retrieve and decrypt user BYOK API Keys
    const decryptedKeys: Record<string, string> = {};
    try {
      const { data: settings } = await supabase
        .from("user_settings")
        .select("api_keys")
        .eq("user_id", user.id)
        .single();
      
      if (settings?.api_keys) {
        const providers = ["openai", "gemini", "claude", "deepseek", "groq"];
        providers.forEach((prov) => {
          const encryptedKey = settings.api_keys[prov];
          if (encryptedKey) {
            const decrypted = decrypt(encryptedKey);
            if (decrypted) {
              decryptedKeys[prov] = decrypted;
            }
          }
        });
        console.log(`[API Chat] Loaded BYOK keys for providers: ${Object.keys(decryptedKeys).join(", ")}`);
        Object.keys(decryptedKeys).forEach((k) => {
          const val = decryptedKeys[k];
          console.log(`  - Provider ${k}: configured=${!!val}, length=${val.length}, startsWith=${val.substring(0, 8)}...`);
        });
      } else {
        console.log("[API Chat] No settings or api_keys found in user_settings table for user", user.id);
      }
    } catch (err) {
      console.warn("[API Chat] Failed to fetch settings API keys:", err);
    }

    // Save user message to database if ids provided
    if (conversationId && userMessageId) {
      try {
        await supabase.from("messages").insert({
          id: userMessageId,
          conversation_id: conversationId,
          role: "user",
          content: activePrompt
        });
      } catch (dbErr) {
        console.warn("[API Chat] Failed to save user message:", dbErr);
      }
    }

    const encoder = new TextEncoder();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const sseStream = new ReadableStream({
      async start(streamController) {
        try {
          const response = await ProviderRegistry.streamWithFailover(
            activePrompt,
            { model: activeModel, temperature, maxTokens, apiKeys: decryptedKeys, userId: user.id, userEmail: user.email },
            (chunk) => {
              const payload = JSON.stringify({ text: chunk, requestId: reqId });
              streamController.enqueue(encoder.encode(`data: ${payload}\n\n`));
            },
            activeProvider,
            controller.signal
          );

          clearTimeout(timeoutId);

          // Save assistant message to Supabase
          if (conversationId && assistantMessageId) {
            try {
              await supabase.from("messages").insert({
                id: assistantMessageId,
                conversation_id: conversationId,
                role: "assistant",
                content: response.content,
                tokens_used: response.tokensUsed,
                latency_ms: response.latencyMs
              });
            } catch (dbErr) {
              console.warn("[API Chat] Failed to save assistant message:", dbErr);
            }
          }

          // Insert usage log record directly on the server
          try {
            const promptTokens = Math.floor(activePrompt.length / 4);
            const completionTokens = Math.floor(response.content.length / 4);
            await supabase
              .from("usage_logs")
              .insert({
                user_id: user.id,
                provider: response.providerUsed || activeProvider,
                model: activeModel,
                prompt_tokens: promptTokens,
                completion_tokens: completionTokens,
                cost: 0.000002 * (promptTokens + completionTokens)
              });
          } catch (dbErr) {
            console.warn("[API Chat] Failed to insert usage log:", dbErr);
          }

          const metaPayload = JSON.stringify({ 
            done: true, 
            tokensUsed: response.tokensUsed, 
            latencyMs: response.latencyMs 
          });
          streamController.enqueue(encoder.encode(`data: ${metaPayload}\n\n`));
        } catch (err: any) {
          clearTimeout(timeoutId);
          const errorMsg = err?.message === "LLM Stream aborted" 
            ? "Request timeout threshold reached" 
            : err?.message || "Stream connection interrupted";
          
          const errPayload = JSON.stringify({ error: true, message: errorMsg });
          streamController.enqueue(encoder.encode(`data: ${errPayload}\n\n`));
        } finally {
          streamController.close();
        }
      }
    });

    return new Response(sseStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      }
    });

  } catch (err: any) {
    return Response.json(
      { 
        requestId: reqId, 
        success: false, 
        error: { code: "SERVER_ERROR", message: err?.message || "Internal server error" } 
      },
      { status: 500 }
    );
  }
}
