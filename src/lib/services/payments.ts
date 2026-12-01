export interface SubscriptionPlan {
  id: string;
  name: string;
  price: string;
  interval: "month" | "year" | "one-time";
  features: string[];
  recommended?: boolean;
}

export interface SubscriptionInfo {
  planId: string;
  planName: string;
  status: string;
  currentPeriodEnd: string | null;
  tokenUsage: number;
  tokenLimit: number;
}

export interface IPaymentService {
  getPlans(): SubscriptionPlan[];
  checkout(planId: string): Promise<string>;
  getSubscriptionInfo(): Promise<SubscriptionInfo>;
}

export const BILLING_PLANS: SubscriptionPlan[] = [
  {
    id: "tier-free",
    name: "Free Access",
    price: "$0",
    interval: "month",
    features: [
      "All AI Agents — fully unlocked",
      "Unlimited chat sessions",
      "Full Workflow Builder access",
      "OpenAI GPT-4o & GPT-4o-mini supported",
      "Bring Your Own API Key (BYOK)",
      "Save, share & export pipelines",
      "Community support"
    ]
  }
];

export class MockPaymentService implements IPaymentService {
  private isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  getPlans(): SubscriptionPlan[] {
    return BILLING_PLANS;
  }

  async checkout(planId: string): Promise<string> {
    if (!this.isBrowser()) return "";
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "checkout", planId })
      });
      const json = await res.json();
      if (json.success && json.url) {
        return json.url;
      }
    } catch (e) {
      console.warn("Stripe Checkout failed, using simulated SaaS checkout redirect:", e);
    }
    
    // Simulated checkout success redirect fallback
    return `/dashboard?checkout_success=true&plan=${planId}`;
  }

  async getSubscriptionInfo(): Promise<SubscriptionInfo> {
    const defaultInfo: SubscriptionInfo = {
      planId: "tier-free",
      planName: "Developer Starter",
      status: "active",
      currentPeriodEnd: new Date(Date.now() + 15 * 86400000).toLocaleDateString(),
      tokenUsage: 0,
      tokenLimit: 15000
    };

    if (!this.isBrowser()) return defaultInfo;

    try {
      const res = await fetch("/api/subscriptions");
      const json = await res.json();
      if (json.success && json.subscription) {
        const sub = json.subscription;
        const plan = BILLING_PLANS.find(p => p.id === sub.planId) || BILLING_PLANS[0];
        
        return {
          planId: sub.planId,
          planName: plan.name,
          status: sub.status === "none" ? "active" : sub.status,
          currentPeriodEnd: sub.periodEnd ? new Date(sub.periodEnd).toLocaleDateString() : defaultInfo.currentPeriodEnd,
          tokenUsage: 0,
          tokenLimit: sub.planId === "tier-enterprise" ? -1 : sub.planId === "tier-pro" ? 2500000 : 15000
        };
      }
    } catch (e) {
      console.warn("Failed to retrieve subscription info from Supabase:", e);
    }
    
    return defaultInfo;
  }
}

export const PaymentService = new MockPaymentService();
export default PaymentService;
