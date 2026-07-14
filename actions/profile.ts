"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buyerProfileSchema, sellerProfileSchema } from "@/lib/validation";

function splitList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
}

/** A buyer (or new user) switches to selling; creates their seller profile. */
export async function becomeSeller(): Promise<void> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        role: "SELLER",
        sellerProfile: {
          upsert: { create: {}, update: {} },
        },
      },
    });
  }
  revalidatePath("/dashboard");
  redirect("/sell/listings/new");
}

export async function saveSellerProfile(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = sellerProfileSchema.safeParse({
    bio: formData.get("bio"),
    yearsInBusiness: formData.get("yearsInBusiness"),
    location: formData.get("location"),
    industries: formData.get("industries"),
  });
  if (!parsed.success) redirect("/dashboard?error=Please+check+your+profile+fields");

  await prisma.sellerProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      bio: parsed.data.bio,
      yearsInBusiness: parsed.data.yearsInBusiness,
      location: parsed.data.location,
      industries: splitList(parsed.data.industries),
    },
    update: {
      bio: parsed.data.bio,
      yearsInBusiness: parsed.data.yearsInBusiness,
      location: parsed.data.location,
      industries: splitList(parsed.data.industries),
    },
  });
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=profile");
}

export async function saveBuyerProfile(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = buyerProfileSchema.safeParse({
    bio: formData.get("bio"),
    locations: formData.get("locations"),
    interests: formData.get("interests"),
  });
  if (!parsed.success) redirect("/dashboard?error=Please+check+your+profile+fields");

  await prisma.buyerProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      bio: parsed.data.bio,
      locations: splitList(parsed.data.locations),
      interests: splitList(parsed.data.interests),
    },
    update: {
      bio: parsed.data.bio,
      locations: splitList(parsed.data.locations),
      interests: splitList(parsed.data.interests),
    },
  });
  revalidatePath("/dashboard");
  redirect("/dashboard?saved=profile");
}
