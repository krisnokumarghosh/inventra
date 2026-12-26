import Stripe from "stripe";

/** The Stripe client. This is a demo, so only a test key is accepted and no real money can move. */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) throw new Error("STRIPE_SECRET_KEY must be set to a Stripe test key (sk_test_…)");

  return new Stripe(key);
}
