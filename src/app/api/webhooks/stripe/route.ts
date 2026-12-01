import { NextRequest } from "next/server";
import stripe from "@/lib/stripe";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

// Initialize Supabase admin client for webhooks (bypass RLS for internal system syncs)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-service-key"
);

export async function POST(request: NextRequest) {
  const reqId = `webhook-${Math.random().toString(36).substr(2, 9)}`;
  const bodyText = await request.text();
  const signature = request.headers.get("stripe-signature") || "";

  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
    let event;

    try {
      event = stripe.webhooks.constructEvent(bodyText, signature, webhookSecret);
    } catch (err: any) {
      console.error(`[Stripe Webhook] Cryptographic validation failed: ${err.message}`);
      return Response.json({ success: false, error: "Invalid signature" }, { status: 400 });
    }

    console.log(`[Stripe Webhook] Received validated event: ${event.type}`);

    // Handle checkout completed or subscription modified
    if (
      event.type === "checkout.session.completed" || 
      event.type === "customer.subscription.updated"
    ) {
      const session = event.data.object as any;
      
      const subscriptionId = session.subscription || session.id;
      const stripeCustomerId = session.customer;
      const planId = session.metadata?.planId || "tier-pro";
      const status = session.status || "active";
      const periodEnd = new Date((session.current_period_end || (Date.now() / 1000 + 86400 * 30)) * 1000).toISOString();
      const userId = session.metadata?.userId;

      if (userId) {
        const { error } = await supabaseAdmin
          .from("subscriptions")
          .upsert({
            id: subscriptionId,
            user_id: userId,
            stripe_customer_id: stripeCustomerId,
            plan_id: planId,
            status,
            period_end: periodEnd
          });

        if (error) throw error;
        console.log(`[Stripe Webhook] Synced subscription ${subscriptionId} for user ${userId}`);
      }
    }

    // Handle customer subscription deleted
    if (event.type === "customer.subscription.deleted") {
      const session = event.data.object as any;
      const subscriptionId = session.id;

      const { error } = await supabaseAdmin
        .from("subscriptions")
        .update({ status: "canceled" })
        .eq("id", subscriptionId);

      if (error) throw error;
      console.log(`[Stripe Webhook] Subscription ${subscriptionId} marked canceled.`);
    }

    return Response.json({ requestId: reqId, success: true });

  } catch (err: any) {
    console.error(`[Stripe Webhook Error] Failed event sync: ${err.message}`);
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}
