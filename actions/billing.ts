"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { appUrl, verifiedUpgradePriceCents } from "@/lib/config";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

/**
 * Start the "Verified listing" upgrade.
 * With Stripe configured: creates a Checkout session and redirects to it.
 * Without Stripe (dev/mock mode): the upgrade succeeds instantly.
 */
export async function startVerifiedUpgrade(listingId: string): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing || (listing.sellerId !== user.id && user.role !== "ADMIN")) {
    redirect("/dashboard?error=Listing+not+found");
  }
  if (listing.tier === "VERIFIED") {
    redirect(`/sell/listings/${listingId}?error=This+listing+is+already+Verified`);
  }

  const amountCents = verifiedUpgradePriceCents();
  const stripe = getStripe();

  if (!stripe) {
    // Mock mode: record the payment and upgrade immediately.
    await prisma.$transaction([
      prisma.payment.create({
        data: {
          userId: user.id,
          listingId: listing.id,
          type: "LISTING_UPGRADE",
          amountCents,
          status: "SUCCEEDED",
        },
      }),
      prisma.listing.update({
        where: { id: listing.id },
        data: { tier: "VERIFIED" },
      }),
    ]);
    redirect(`/sell/listings/${listingId}?upgraded=mock`);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: "Verified listing upgrade",
            description: `Verification badge and priority placement for "${listing.title}"`,
          },
        },
      },
    ],
    customer_email: user.email,
    metadata: { listingId: listing.id, userId: user.id },
    success_url: `${appUrl()}/sell/listings/${listing.id}?upgraded=1`,
    cancel_url: `${appUrl()}/sell/listings/${listing.id}?upgraded=cancelled`,
  });

  await prisma.payment.create({
    data: {
      userId: user.id,
      listingId: listing.id,
      type: "LISTING_UPGRADE",
      amountCents,
      status: "INITIATED",
      stripeSessionId: session.id,
    },
  });

  if (!session.url) {
    redirect(`/sell/listings/${listingId}?error=Could+not+start+checkout`);
  }
  redirect(session.url);
}
