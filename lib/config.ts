/**
 * App-wide constants and environment-derived configuration.
 * Rename the product here if needed - the UI reads these constants.
 */
export const APP_NAME = "MainStreet Handoff";
export const APP_TAGLINE =
  "The simple, safe way to hand your business to its next owner.";

export function appUrl(): string {
  return (
    process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000"
  );
}

export function adminEmail(): string {
  return process.env.ADMIN_EMAIL ?? "admin@example.com";
}

/** Placeholder success fee (percent of sale price). 0 disables it. */
export function successFeePercent(): number {
  const v = Number(process.env.SUCCESS_FEE_PERCENT ?? "0");
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/** One-time price of the Verified listing upgrade, in cents. */
export function verifiedUpgradePriceCents(): number {
  const v = Number(process.env.VERIFIED_UPGRADE_PRICE_CENTS ?? "14900");
  return Number.isFinite(v) && v > 0 ? Math.round(v) : 14900;
}

/** "post" = publish immediately, "pre" = admin approves before going live. */
export function moderationMode(): "post" | "pre" {
  return process.env.MODERATION_MODE === "pre" ? "pre" : "post";
}

export const CATEGORIES = [
  "HVAC & Heating",
  "Plumbing",
  "Electrical Services",
  "Landscaping & Lawn Care",
  "Cleaning Services",
  "Laundromat",
  "Dry Cleaner",
  "Restaurant",
  "Coffee Shop",
  "Bakery",
  "Bar & Tavern",
  "Hair Salon & Barber",
  "Pet Grooming & Boarding",
  "Auto Repair",
  "Car Wash",
  "Retail Store",
  "Hardware Store",
  "Convenience Store",
  "Fitness Studio",
  "Childcare & Preschool",
  "Other Local Service",
] as const;

export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY", "DC",
] as const;

export const GROWTH_TRENDS = ["Growing", "Steady", "Declining"] as const;

/** Standard LOI contingency options, in plain language. */
export const CONTINGENCY_OPTIONS = [
  "Buyer reviews the full books and records (due diligence)",
  "Buyer secures financing or proof of funds",
  "Lease is transferred or renewed on acceptable terms",
  "Licenses and permits transfer successfully",
  "Seller provides a transition/training period",
  "No major change in the business before closing",
  "Attorney review of final purchase agreement",
] as const;
