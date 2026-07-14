"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { welcomeEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { registerSchema, type RegisterInput } from "@/lib/validation";

export interface RegisterResult {
  ok: boolean;
  error?: string;
}

/** Create an account with email + password and a chosen role. */
export async function registerUser(input: RegisterInput): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the form",
    };
  }
  const { name, email, password, role } = parsed.data;

  const rl = rateLimit(`register:${email}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { ok: false, error: "Too many attempts. Please try again later." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return {
      ok: false,
      error: "An account with this email already exists. Try signing in instead.",
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      ...(role === "SELLER"
        ? { sellerProfile: { create: {} } }
        : { buyerProfile: { create: {} } }),
    },
  });

  await sendEmail(welcomeEmail(email, name, role));
  return { ok: true };
}
