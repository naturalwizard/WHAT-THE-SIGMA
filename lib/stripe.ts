import Stripe from "stripe";

/**
 * Lazy Stripe client. Returns null when STRIPE_SECRET_KEY is unset,
 * which switches billing into "mock mode" (upgrades succeed instantly)
 * so the app runs end-to-end without a Stripe account.
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, { typescript: true });
}
