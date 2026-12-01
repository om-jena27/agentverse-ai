import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { decrypt } from "@/lib/security/encryption";
import { ProviderRegistry } from "@/lib/services/llm";

export async function GET(request: NextRequest) {
  const reqId = `diag-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Operator session required." } },
        { status: 401 }
      );
    }

    // Retrieve user settings
    const { data: settings } = await supabase
      .from("user_settings")
      .select("api_keys")
      .eq("user_id", user.id)
      .single();

    const userKeys = settings?.api_keys || {};
    console.log(`[Diagnostics API] For user ${user.id}, loaded raw user keys keys: ${Object.keys(userKeys).join(", ")}`);
    Object.keys(userKeys).forEach(k => {
      const hasVal = !!userKeys[k] && userKeys[k] !== "";
      console.log(`  - ${k}: present=${hasVal}, length=${userKeys[k]?.length || 0}`);
    });

    const providers = [
      { id: "openai", name: "GPT-4o (OpenAI)", envKey: process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY }
    ];

    const diagnostics = providers.map((prov) => {
      const isPlatformSet = !!prov.envKey && !prov.envKey.includes("placeholder") && prov.envKey !== "";
      
      const rawUserKey = userKeys[prov.id];
      let isUserSet = false;
      if (rawUserKey && rawUserKey.trim() !== "") {
        const decrypted = decrypt(rawUserKey);
        if (decrypted && !decrypted.includes("•") && !decrypted.includes("*")) {
          isUserSet = true;
        }
      }
      
      let status: "user-key" | "platform" | "unavailable" = "unavailable";
      if (isUserSet) {
        status = "user-key";
      } else if (isPlatformSet) {
        status = "platform";
      }

      return {
        id: prov.id,
        name: prov.name,
        platformConfigured: isPlatformSet,
        userConfigured: isUserSet,
        status
      };
    });

    return Response.json({
      requestId: reqId,
      success: true,
      diagnostics
    });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "DIAGNOSTICS_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const reqId = `test-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Operator session required." } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { provider = "openai", model = "gpt-4o-mini" } = body;

    if (provider !== "openai") {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "INVALID_PROVIDER", message: "Only openai provider test is supported." } },
        { status: 400 }
      );
    }

    // Load user settings
    const { data: settings } = await supabase
      .from("user_settings")
      .select("api_keys")
      .eq("user_id", user.id)
      .single();

    const userKeys = settings?.api_keys || {};
    const encryptedKey = userKeys.openai;
    let apiKey = "";

    if (encryptedKey) {
      apiKey = decrypt(encryptedKey);
    }

    // Fallback to env key
    if (!apiKey) {
      apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
    }

    if (!apiKey || apiKey.trim() === "" || apiKey.includes("placeholder")) {
      return Response.json({
        requestId: reqId,
        success: false,
        error: { code: "KEY_MISSING", message: "OpenAI API key not configured" }
      });
    }

    // Send a simple "Hello" prompt using OpenAIProvider complete method
    const start = Date.now();
    try {
      const openaiProvider = ProviderRegistry.getProvider("openai");
      const testResult = await openaiProvider.complete("Hello, respond with 'Verified'", {
        model,
        apiKeys: { openai: apiKey },
        userId: user.id,
        userEmail: user.email,
        requestId: reqId
      });

      return Response.json({
        requestId: reqId,
        success: true,
        latencyMs: Date.now() - start,
        message: "OpenAI connection verified successfully",
        modelUsed: model,
        responseSample: testResult.content
      });
    } catch (apiErr: any) {
      return Response.json({
        requestId: reqId,
        success: false,
        error: { code: "API_TEST_FAILED", message: apiErr?.message || "OpenAI API connection test failed" }
      });
    }

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "TEST_CONNECTION_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}
