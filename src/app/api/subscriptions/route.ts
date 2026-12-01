import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import stripe from "@/lib/stripe";

export async function GET(request: NextRequest) {
  const reqId = `sub-${Math.random().toString(36).substr(2, 9)}`;

  try {
    const supabase = await createClient();


    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Invalid auth credentials" } }, { status: 401 });
    }

    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error || !subscription) {
      return Response.json({
        requestId: reqId,
        success: true,
        subscription: { planId: "tier-free", status: "none", periodEnd: null }
      });
    }

    return Response.json({
      requestId: reqId,
      success: true,
      subscription: {
        planId: subscription.plan_id,
        status: subscription.status,
        periodEnd: subscription.period_end
      }
    });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "BILLING_STATE_FAILED", message: err?.message } }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const reqId = `sub-${Math.random().toString(36).substr(2, 9)}`;
  const origin = request.nextUrl.origin;

  try {
    const body = await request.json();
    const { action = "checkout", planId = "tier-free" } = body;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ requestId: reqId, success: false, error: { code: "UNAUTHORIZED", message: "Auth required" } }, { status: 401 });
    }

    // Since the site is free, checkout is a direct mock redirect
    if (action === "checkout") {
      return Response.json({ 
        requestId: reqId, 
        success: true, 
        url: `${origin}/dashboard?checkout_success=true&plan=${planId}` 
      });
    }

    if (action === "portal") {
      return Response.json({ 
        requestId: reqId, 
        success: true, 
        url: `${origin}/dashboard` 
      });
    }

    return Response.json({ requestId: reqId, success: false, error: { code: "INVALID_ACTION", message: "Unknown payment action" } }, { status: 400 });

  } catch (err: any) {
    return Response.json({ requestId: reqId, success: false, error: { code: "STRIPE_SESSION_FAILED", message: err?.message } }, { status: 500 });
  }
}
