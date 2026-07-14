import { z } from "zod";
import { CATEGORIES, GROWTH_TRENDS, US_STATES } from "./config";

/** "" -> undefined, "$350,000" -> 350000. Forgiving inputs for older users. */
const money = z.preprocess((v) => {
  if (v == null) return undefined;
  const s = String(v).trim().replace(/[$,\s]/g, "");
  if (s === "") return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : NaN;
}, z.number().int().min(0).max(1_000_000_000).optional());

const optionalInt = (min: number, max: number) =>
  z.preprocess((v) => {
    if (v == null) return undefined;
    const s = String(v).trim();
    if (s === "") return undefined;
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n) : NaN;
  }, z.number().int().min(min).max(max).optional());

const optionalFloat = (min: number, max: number) =>
  z.preprocess((v) => {
    if (v == null) return undefined;
    const s = String(v).trim().replace(/%/g, "");
    if (s === "") return undefined;
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }, z.number().min(min).max(max).optional());

const trimmed = (max: number) =>
  z.preprocess(
    (v) => (v == null ? undefined : String(v).trim() || undefined),
    z.string().max(max).optional(),
  );

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(120),
  email: z.string().trim().toLowerCase().email("That email doesn't look right"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  role: z.enum(["SELLER", "BUYER"]),
});
export type RegisterInput = z.infer<typeof registerSchema>;

// --- Listing wizard steps ---

export const basicsSchema = z.object({
  title: trimmed(140),
  category: z.preprocess(
    (v) => (v == null || v === "" ? undefined : v),
    z.enum(CATEGORIES).optional(),
  ),
  description: trimmed(5000),
  reasonForSelling: trimmed(2000),
  yearFounded: optionalInt(1850, new Date().getFullYear()),
  employees: optionalInt(0, 10000),
  hours: trimmed(200),
  address: trimmed(200),
  city: trimmed(100),
  state: z.preprocess(
    (v) => (v == null || v === "" ? undefined : String(v).toUpperCase()),
    z.enum(US_STATES).optional(),
  ),
  zip: z.preprocess(
    (v) => (v == null || String(v).trim() === "" ? undefined : String(v).trim()),
    z.string().regex(/^\d{5}(-\d{4})?$/, "ZIP should look like 12345").optional(),
  ),
});

export const financialsSchema = z.object({
  revenueLTM: money,
  cashFlowLTM: money,
  growthTrend: z.preprocess(
    (v) => (v == null || v === "" ? undefined : v),
    z.enum(GROWTH_TRENDS).optional(),
  ),
  seasonality: trimmed(2000),
});

export const termsSchema = z.object({
  askingPrice: money,
  downPaymentDesired: money,
  sellerFinancing: checkbox,
  financingTermMonths: optionalInt(6, 480),
  financingRate: optionalFloat(0, 30),
  contingencies: trimmed(2000),
});

export const verificationSchema = z.object({
  identity: checkbox,
  ownership: checkbox,
  compliance: checkbox,
});

// --- LOI ---

export const loiSchema = z.object({
  price: z.preprocess((v) => {
    const s = String(v ?? "").trim().replace(/[$,\s]/g, "");
    return s === "" ? undefined : Number(s);
  }, z.number({ required_error: "Please enter an offer price" }).int().positive().max(1_000_000_000)),
  structure: z.enum(["ASSET", "STOCK", "MIX"]),
  downPayment: money.default(0),
  sellerFinancing: checkbox,
  financingTermMonths: optionalInt(6, 480),
  financingRate: optionalFloat(0, 30),
  contingencies: z.array(z.string().max(300)).max(20).default([]),
  timelineNotes: trimmed(3000),
});

// --- Profiles, searches, concierge ---

export const sellerProfileSchema = z.object({
  bio: trimmed(3000),
  yearsInBusiness: optionalInt(0, 100),
  location: trimmed(150),
  industries: trimmed(300),
});

export const buyerProfileSchema = z.object({
  bio: trimmed(3000),
  locations: trimmed(300),
  interests: trimmed(300),
});

export const savedSearchSchema = z.object({
  name: z.string().trim().min(1, "Give this search a name").max(80),
  params: z.string().max(2000),
});

export const conciergeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone: trimmed(40),
  topic: z.string().trim().min(2).max(120),
  message: z.string().trim().min(5).max(5000),
});

export const dataRoomMessageSchema = z.object({
  subject: z.string().trim().min(2).max(150),
  message: z.string().trim().min(5).max(5000),
});
