import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Central feature flags registry stored on the server memory
let featureFlags = {
  streamingActive: true,
  workflowV2: false,
  customApiKeyOverride: true,
  maintenanceMode: false
};

const telemetryLogs = [
  "DB Connection Pool initialized [5432]",
  "API request received: POST /v1/chat/completions (DeepSeek-V3)",
  "Cron task finished: backup_workflow_database (size: 42.1MB)",
  "Payment webhook parsed: invoice.payment_succeeded (PRO)",
  "Stripe event verification complete",
  "Model latency check: OpenAI [142ms], Gemini [280ms], Claude [180ms]",
  "Cache invalidation processed for key: global_agents_list",
  "Memory footprint within limits: heap used 142MB / 1024MB"
];

export async function GET(request: NextRequest) {
  const reqId = `adm-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const supabase = await createClient();
    // Fetch user role (only admin users allowed)
    let isAdmin = false;
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      
      if (profile?.role === "admin") {
        isAdmin = true;
      }
    }

    if (!isAdmin) {
      return Response.json(
        { requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Operator rights required." } },
        { status: 403 }
      );
    }

    // Ping check database connection pool latency
    const start = Date.now();
    let dbPing = 14;
    try {
      await supabase.from("profiles").select("count", { count: "exact", head: true });
      dbPing = Date.now() - start;
    } catch {
      dbPing = 999;
    }

    // Accumulate total payments revenue
    let totalRevenue = 0;
    let activeOperatorsCount = 0;

    const { data: subs } = await supabase.from("subscriptions").select("plan_id");
    if (subs) {
      const proCount = subs.filter(s => s.plan_id === "tier-pro").length;
      const entCount = subs.filter(s => s.plan_id === "tier-enterprise").length;
      totalRevenue = (proCount * 29) + (entCount * 199);
      activeOperatorsCount = subs.length;
    }

    return Response.json({
      requestId: reqId,
      success: true,
      stats: {
        totalRevenue,
        activeUsers: activeOperatorsCount,
        dbPing,
        apiRequestRate: 1420
      },
      flags: featureFlags,
      logs: telemetryLogs
    });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "ADMIN_DIAGNOSTICS_FAILED", message: err?.message } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const reqId = `adm-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const body = await request.json();
    const { flags } = body;

    if (flags) {
      featureFlags = { ...featureFlags, ...flags };
      
      const timestamp = new Date().toLocaleTimeString();
      telemetryLogs.push(`[${timestamp}] Feature flags updated: ${JSON.stringify(flags)}`);
      
      return Response.json({ requestId: reqId, success: true, flags: featureFlags });
    }

    return Response.json({ requestId: reqId, success: false, error: { code: "INVALID_BODY", message: "Flags required" } }, { status: 400 });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "FLAG_UPDATE_FAILED", message: err?.message } }, { status: 500 });
  }
}
