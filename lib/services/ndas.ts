import type { Listing, NDA, User } from "@prisma/client";
import { prisma } from "../db";
import { generateNdaPdf } from "../pdf/nda";
import { buildStorageKey, putFile } from "../storage";

export type NdaWithContext = NDA & {
  listing: Listing & { seller: User };
  buyer: User;
};

/** A buyer asks to see the private details of a listing. */
export async function requestNda(
  listingId: string,
  buyerId: string,
): Promise<NdaWithContext> {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: { seller: true },
  });
  if (!listing) throw new Error("Listing not found");
  if (!["ACTIVE", "UNDER_CONTRACT"].includes(listing.status)) {
    throw new Error("This listing is not accepting requests right now");
  }
  if (listing.sellerId === buyerId) {
    throw new Error("You cannot request access to your own listing");
  }

  const existing = await prisma.nDA.findUnique({
    where: { listingId_buyerId: { listingId, buyerId } },
    include: { listing: { include: { seller: true } }, buyer: true },
  });
  if (existing) return existing;

  const [nda] = await prisma.$transaction([
    prisma.nDA.create({
      data: { listingId, buyerId },
      include: { listing: { include: { seller: true } }, buyer: true },
    }),
    prisma.listing.update({
      where: { id: listingId },
      data: { ndaCount: { increment: 1 } },
    }),
  ]);
  return nda;
}

/** Buyer signs the NDA: generates and stores the signed PDF, unlocks the data room. */
export async function signNda(
  ndaId: string,
  buyerId: string,
  signerName: string,
): Promise<NdaWithContext> {
  const nda = await prisma.nDA.findUnique({
    where: { id: ndaId },
    include: { listing: { include: { seller: true } }, buyer: true },
  });
  if (!nda || nda.buyerId !== buyerId) throw new Error("NDA not found");
  if (nda.status === "DECLINED") {
    throw new Error("This request was declined by the seller");
  }
  if (nda.status === "SIGNED") return nda;

  const signedAt = new Date();
  const pdfBytes = await generateNdaPdf({
    listingTitle: nda.listing.title,
    businessLocation: [nda.listing.city, nda.listing.state]
      .filter(Boolean)
      .join(", ") || "United States",
    sellerName: nda.listing.seller.name ?? "The Seller",
    buyerName: signerName,
    buyerEmail: nda.buyer.email,
    signedAt,
  });

  const key = buildStorageKey(`ndas/${nda.listingId}`, `nda-${nda.id}.pdf`);
  await putFile(key, pdfBytes, "application/pdf");

  return prisma.nDA.update({
    where: { id: nda.id },
    data: {
      status: "SIGNED",
      signerName,
      signedAt,
      signedPdfUrl: key,
    },
    include: { listing: { include: { seller: true } }, buyer: true },
  });
}

/** Seller (or admin) declines an access request. */
export async function declineNda(
  ndaId: string,
  actorId: string,
  isAdmin: boolean,
): Promise<NdaWithContext> {
  const nda = await prisma.nDA.findUnique({
    where: { id: ndaId },
    include: { listing: { include: { seller: true } }, buyer: true },
  });
  if (!nda) throw new Error("NDA not found");
  if (!isAdmin && nda.listing.sellerId !== actorId) {
    throw new Error("Only the seller can decline this request");
  }
  if (nda.status === "SIGNED") {
    throw new Error("This NDA is already signed and cannot be declined");
  }
  return prisma.nDA.update({
    where: { id: nda.id },
    data: { status: "DECLINED" },
    include: { listing: { include: { seller: true } }, buyer: true },
  });
}

/** True when the buyer has a signed NDA for the listing (or owns/administers it). */
export async function hasDataRoomAccess(
  listingId: string,
  user: { id: string; role: string },
): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { sellerId: true },
  });
  if (!listing) return false;
  if (listing.sellerId === user.id) return true;
  const nda = await prisma.nDA.findUnique({
    where: { listingId_buyerId: { listingId, buyerId: user.id } },
    select: { status: true },
  });
  return nda?.status === "SIGNED";
}
