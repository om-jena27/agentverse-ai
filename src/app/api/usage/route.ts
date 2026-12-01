import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const reqId = `usage-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const supabase = await createClient();


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Auth session required" } }, { status: 401 });
    }

    // Retrieve last 7 days of usage logs
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const { data: logs, error } = await supabase
      .from("usage_logs")
      .select("*")
      .eq("user_id", user.id)
      .gte("created_at", startDate.toISOString());

    if (error) throw error;

    // Group logs by day
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const grouped = new Map<string, { day: string; tokens: number; runs: number }>();
    
    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const name = dayNames[d.getDay()];
      grouped.set(name, { day: name, tokens: 0, runs: 0 });
    }

    let totalTokens = 0;
    let estimatedCost = 0;

    (logs || []).forEach(log => {
      const logDate = new Date(log.created_at);
      const name = dayNames[logDate.getDay()];
      const val = grouped.get(name);
      
      const tokensCount = log.prompt_tokens + log.completion_tokens;
      totalTokens += tokensCount;
      estimatedCost += Number(log.cost || 0);

      if (val) {
        val.tokens += tokensCount;
        val.runs += 1;
        grouped.set(name, val);
      }
    });

    return Response.json({
      requestId: reqId,
      success: true,
      weeklyUsage: Array.from(grouped.values()),
      totals: {
        totalTokens,
        totalRuns: logs?.length || 0,
        estimatedCost: Number(estimatedCost.toFixed(4)),
        tokenLimit: 2500000 // Pro cap limit
      }
    });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "USAGE_FETCH_FAILED", message: err?.message } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const reqId = `usage-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const body = await request.json();
    const { provider, model, promptTokens, completionTokens, cost } = body;



    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Auth required" } }, { status: 401 });
    }

    const { error } = await supabase
      .from("usage_logs")
      .insert({
        user_id: user.id,
        provider,
        model,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        cost: cost || 0.000002 * (promptTokens + completionTokens)
      });

    if (error) throw error;
    return Response.json({ requestId: reqId, success: true });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "LOGGING_FAILED", message: err?.message } }, { status: 500 });
  }
}
