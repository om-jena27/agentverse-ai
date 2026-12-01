import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "placeholder-stripe-secret-key", {
  apiVersion: "2025-01-27.acacia" as any
});

export default stripe;
