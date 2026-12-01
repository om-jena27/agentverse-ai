import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { decrypt } from "@/lib/security/encryption";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const reqId = `models-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Operator session required." } },
        { status: 401 }
      );
    }

    // Retrieve settings
    const { data: settings } = await supabase
      .from("user_settings")
      .select("api_keys")
      .eq("user_id", user.id)
      .single();

    const userKeys = settings?.api_keys || {};
    const encryptedKey = userKeys.gemini;
    let apiKey = "";

    if (encryptedKey) {
      apiKey = decrypt(encryptedKey);
    }

    if (!apiKey) {
      apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
    }

    if (!apiKey || apiKey.trim() === "" || apiKey.includes("placeholder")) {
      return Response.json({
        requestId: reqId,
        success: false,
        error: { code: "KEY_MISSING", message: "Gemini API key not configured" }
      });
    }

    // Query Google AI SDK for available models
    const ai = new GoogleGenAI({ apiKey });
    const modelsResponse = await ai.models.list();

    // Filter models supporting content generation
    const modelsArray = modelsResponse.page || [];
    const availableModels = modelsArray
      .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m: any) => {
        const cleanId = m.name?.replace("models/", "") || "";
        return {
          id: cleanId,
          name: m.displayName || cleanId,
          description: m.description
        };
      });

    console.log("Fetched available models from Google API for this key:", availableModels);

    return Response.json({
      requestId: reqId,
      success: true,
      models: availableModels
    });

  } catch (err: any) {
    console.error("[Gemini Models Fetch Failed]:", err);
    return Response.json(
      { 
        requestId: reqId, 
        success: false, 
        error: { code: "MODELS_FETCH_FAILED", message: err?.message || "Failed to list Gemini models" } 
      },
      { status: 500 }
    );
  }
}
