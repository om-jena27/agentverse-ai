import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { encrypt, decrypt } from "@/lib/security/encryption";

const MASK_STRING = "••••••••••••";

export async function GET(request: NextRequest) {
  const reqId = `set-${Math.random().toString(36).substr(2, 9)}`;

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
    let { data: dbSettings, error } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error || !dbSettings) {
      // Create defaults
      const { data: inserted, error: insertErr } = await supabase
        .from("user_settings")
        .insert({
          user_id: user.id,
          appearance: "vision",
          appearance_theme: "blue",
          language: "English (US)",
          notifications_enabled: true,
          default_provider: "OpenAI",
          api_keys: {},
          privacy_telemetry: false
        })
        .select()
        .single();
      
      if (insertErr) throw insertErr;
      dbSettings = inserted;
    }

    // Mask API keys for safe transmission to client
    const rawKeys = dbSettings.api_keys || {};
    const maskedKeys: Record<string, string> = {};
    if (rawKeys.openai) {
      maskedKeys.openai = MASK_STRING;
    }

    return Response.json({
      requestId: reqId,
      success: true,
      settings: {
        appearance: dbSettings.appearance,
        appearanceTheme: dbSettings.appearance_theme || "blue",
        language: dbSettings.language,
        notificationsEnabled: dbSettings.notifications_enabled,
        defaultProvider: dbSettings.default_provider,
        apiKeys: maskedKeys,
        privacyTelemetry: dbSettings.privacy_telemetry
      }
    });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "SETTINGS_GET_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const reqId = `set-${Math.random().toString(36).substr(2, 9)}`;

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
    const { appearance, appearanceTheme, language, notificationsEnabled, defaultProvider, apiKeys = {}, privacyTelemetry } = body;

    // Fetch existing encrypted keys
    const { data: existing } = await supabase
      .from("user_settings")
      .select("api_keys")
      .eq("user_id", user.id)
      .single();

    const existingKeys = existing?.api_keys || {};
    const finalKeys: Record<string, string> = {};

    // Determine final encrypted keys to store
    const providers = ["openai"];
    providers.forEach((prov) => {
      const inputVal = apiKeys[prov];
      const isMasked = inputVal && (inputVal === MASK_STRING || inputVal.includes("•") || inputVal.includes("*"));
      if (isMasked) {
        // Retain existing encrypted key if user didn't type a new one
        if (existingKeys[prov]) {
          finalKeys[prov] = existingKeys[prov];
        }
      } else if (inputVal && inputVal.trim() !== "") {
        // Encrypt new real key
        finalKeys[prov] = encrypt(inputVal.trim());
      } else {
        // Key cleared
        finalKeys[prov] = "";
      }
    });

    const { data: updated, error } = await supabase
      .from("user_settings")
      .upsert({
        user_id: user.id,
        appearance: appearance || "vision",
        appearance_theme: appearanceTheme || "blue",
        language: language || "English (US)",
        notifications_enabled: notificationsEnabled ?? true,
        default_provider: "OpenAI",
        api_keys: finalKeys,
        privacy_telemetry: privacyTelemetry ?? false
      })
      .select()
      .single();

    if (error) throw error;

    // Mask for output
    const maskedKeys: Record<string, string> = {};
    providers.forEach((prov) => {
      if (finalKeys[prov]) {
        maskedKeys[prov] = MASK_STRING;
      }
    });

    return Response.json({
      requestId: reqId,
      success: true,
      settings: {
        appearance: updated.appearance,
        appearanceTheme: updated.appearance_theme,
        language: updated.language,
        notificationsEnabled: updated.notifications_enabled,
        defaultProvider: updated.default_provider,
        apiKeys: maskedKeys,
        privacyTelemetry: updated.privacy_telemetry
      }
    });

  } catch (err: any) {
    return Response.json(
      { requestId: reqId, success: false, error: { code: "SETTINGS_SAVE_FAILED", message: err?.message } },
      { status: 500 }
    );
  }
}
