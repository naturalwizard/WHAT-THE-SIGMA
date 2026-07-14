import type { DealRoom, Listing, LOI, User } from "@prisma/client";
import { prisma } from "../db";
import { generateLoiPdf } from "../pdf/loi";
import { buildStorageKey, putFile } from "../storage";
import { createDealRoomForLoi } from "./deals";

export interface LoiTerms {
  price: number;
  structure: "ASSET" | "STOCK" | "MIX";
  downPayment: number;
  financingTermMonths?: number | null;
  financingRate?: number | null;
  contingencies: string[];
  timelineNotes?: string | null;
}

export type LoiWithContext = LOI & {
  listing: Listing;
  buyer: User;
  seller: User;
};

const loiInclude = { listing: true, buyer: true, seller: true } as const;

/** Buyer drafts an LOI. Requires a signed NDA for the listing. */
export async function createLoi(
  listingId: string,
  buyerId: string,
  terms: LoiTerms,
): Promise<LoiWithContext> {
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new Error("Listing not found");
  if (listing.sellerId === buyerId) {
    throw new Error("You cannot make an offer on your own listing");
  }

  const nda = await prisma.nDA.findUnique({
    where: { listingId_buyerId: { listingId, buyerId } },
  });
  if (nda?.status !== "SIGNED") {
    throw new Error("Sign the NDA before making an offer");
  }

  const existing = await prisma.lOI.findUnique({
    where: { listingId_buyerId: { listingId, buyerId } },
  });
  if (existing && existing.status !== "DECLINED") {
    throw new Error("You already have an offer for this listing");
  }

  const data = {
    price: terms.price,
    structure: terms.structure,
    downPayment: terms.downPayment,
    financingTermMonths: terms.financingTermMonths ?? null,
    financingRate: terms.financingRate ?? null,
    contingencies: terms.contingencies,
    timelineNotes: terms.timelineNotes ?? null,
    status: "DRAFT" as const,
    lastActionBy: buyerId,
    buyerSignName: null,
    buyerSignedAt: null,
    sellerSignName: null,
    sellerSignedAt: null,
  };

  if (existing) {
    return prisma.lOI.update({
      where: { id: existing.id },
      data,
      include: loiInclude,
    });
  }

  return prisma.lOI.create({
    data: { listingId, buyerId, sellerId: listing.sellerId, ...data },
    include: loiInclude,
  });
}

/** Either party proposes new terms. Clears signatures; seller edits become a counter. */
export async function updateLoiTerms(
  loiId: string,
  userId: string,
  terms: LoiTerms,
): Promise<LoiWithContext> {
  const loi = await prisma.lOI.findUnique({ where: { id: loiId } });
  if (!loi) throw new Error("Offer not found");
  const isBuyer = loi.buyerId === userId;
  const isSeller = loi.sellerId === userId;
  if (!isBuyer && !isSeller) throw new Error("You are not part of this offer");
  if (["SIGNED", "DECLINED"].includes(loi.status)) {
    throw new Error("This offer is finalized and can no longer be edited");
  }

  const status = isSeller ? "COUNTER" : loi.status === "DRAFT" ? "DRAFT" : "SENT";

  return prisma.lOI.update({
    where: { id: loi.id },
    data: {
      price: terms.price,
      structure: terms.structure,
      downPayment: terms.downPayment,
      financingTermMonths: terms.financingTermMonths ?? null,
      financingRate: terms.financingRate ?? null,
      contingencies: terms.contingencies,
      timelineNotes: terms.timelineNotes ?? null,
      status,
      lastActionBy: userId,
      buyerSignName: null,
      buyerSignedAt: null,
      sellerSignName: null,
      sellerSignedAt: null,
    },
    include: loiInclude,
  });
}

/** Buyer sends the drafted LOI to the seller. */
export async function sendLoi(loiId: string, buyerId: string): Promise<LoiWithContext> {
  const loi = await prisma.lOI.findUnique({ where: { id: loiId } });
  if (!loi || loi.buyerId !== buyerId) throw new Error("Offer not found");
  if (loi.status !== "DRAFT") throw new Error("This offer was already sent");
  return prisma.lOI.update({
    where: { id: loi.id },
    data: { status: "SENT", lastActionBy: buyerId },
    include: loiInclude,
  });
}

export interface SignLoiResult {
  loi: LoiWithContext;
  bothSigned: boolean;
  dealRoom: DealRoom | null;
}

/**
 * A party signs the LOI (typed signature). When both have signed:
 * final PDF is generated and stored, the listing goes UNDER_CONTRACT,
 * and a deal room is opened with the standard checklist.
 */
export async function signLoi(
  loiId: string,
  userId: string,
  signName: string,
): Promise<SignLoiResult> {
  const loi = await prisma.lOI.findUnique({
    where: { id: loiId },
    include: loiInclude,
  });
  if (!loi) throw new Error("Offer not found");
  const isBuyer = loi.buyerId === userId;
  const isSeller = loi.sellerId === userId;
  if (!isBuyer && !isSeller) throw new Error("You are not part of this offer");
  if (loi.status === "DECLINED") throw new Error("This offer was declined");
  if (loi.status === "SIGNED") {
    return { loi, bothSigned: true, dealRoom: await existingDealRoom(loi.id) };
  }
  if (loi.status === "DRAFT" && isSeller) {
    throw new Error("The buyer has not sent this offer yet");
  }

  const now = new Date();
  const buyerSignedAt = isBuyer ? now : loi.buyerSignedAt;
  const sellerSignedAt = isSeller ? now : loi.sellerSignedAt;
  const buyerSignName = isBuyer ? signName : loi.buyerSignName;
  const sellerSignName = isSeller ? signName : loi.sellerSignName;
  const bothSigned = Boolean(buyerSignedAt && sellerSignedAt);

  let signedPdfUrl = loi.signedPdfUrl;
  if (bothSigned) {
    const pdfBytes = await generateLoiPdf({
      listingTitle: loi.listing.title,
      businessLocation:
        [loi.listing.city, loi.listing.state].filter(Boolean).join(", ") ||
        "United States",
      sellerName: loi.seller.name ?? "The Seller",
      buyerName: loi.buyer.name ?? "The Buyer",
      price: loi.price,
      structure: loi.structure,
      downPayment: loi.downPayment,
      financingTermMonths: loi.financingTermMonths,
      financingRate: loi.financingRate,
      contingencies: loi.contingencies,
      timelineNotes: loi.timelineNotes,
      buyerSignName,
      buyerSignedAt,
      sellerSignName,
      sellerSignedAt,
    });
    const key = buildStorageKey(`lois/${loi.listingId}`, `loi-${loi.id}.pdf`);
    await putFile(key, pdfBytes, "application/pdf");
    signedPdfUrl = key;
  }

  const updated = await prisma.lOI.update({
    where: { id: loi.id },
    data: {
      buyerSignName,
      buyerSignedAt,
      sellerSignName,
      sellerSignedAt,
      lastActionBy: userId,
      status: bothSigned ? "SIGNED" : loi.status === "DRAFT" ? "SENT" : loi.status,
      signedPdfUrl,
    },
    include: loiInclude,
  });

  let dealRoom: DealRoom | null = null;
  if (bothSigned) {
    await prisma.listing.update({
      where: { id: loi.listingId },
      data: { status: "UNDER_CONTRACT" },
    });
    dealRoom = await createDealRoomForLoi(updated);
  }

  return { loi: updated, bothSigned, dealRoom };
}

export async function declineLoi(
  loiId: string,
  userId: string,
): Promise<LoiWithContext> {
  const loi = await prisma.lOI.findUnique({ where: { id: loiId } });
  if (!loi) throw new Error("Offer not found");
  if (loi.buyerId !== userId && loi.sellerId !== userId) {
    throw new Error("You are not part of this offer");
  }
  if (loi.status === "SIGNED") {
    throw new Error("This offer is already signed by both parties");
  }
  return prisma.lOI.update({
    where: { id: loi.id },
    data: { status: "DECLINED", lastActionBy: userId },
    include: loiInclude,
  });
}

async function existingDealRoom(loiId: string): Promise<DealRoom | null> {
  return prisma.dealRoom.findUnique({ where: { loiId } });
}
