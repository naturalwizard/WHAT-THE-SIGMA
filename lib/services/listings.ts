import type { Listing, Prisma } from "@prisma/client";
import { moderationMode } from "../config";
import { prisma } from "../db";
import { distanceMiles } from "../geo";
import { uniqueSlug } from "../slug";
import { checklistIsComplete } from "../trust";

export async function createDraftListing(sellerId: string): Promise<Listing> {
  return prisma.listing.create({
    data: {
      sellerId,
      title: "My business",
      slug: uniqueSlug("my-business"),
      status: "DRAFT",
      draftStep: 1,
    },
  });
}

/** Plain-language list of what's missing before a listing can be published. */
export function listingCompleteness(
  listing: Listing,
  documentsCount: number,
): string[] {
  const missing: string[] = [];
  if (!listing.title || listing.title.trim().length < 3 || listing.title === "My business")
    missing.push("Give your listing a title (step 1)");
  if (!listing.category) missing.push("Choose a business category (step 1)");
  if (!listing.city || !listing.state)
    missing.push("Add your city and state (step 1)");
  if (!listing.description || listing.description.trim().length < 40)
    missing.push("Describe your business in a few sentences (step 1)");
  if (listing.revenueLTM == null)
    missing.push("Enter your last 12 months of revenue (step 2)");
  if (listing.cashFlowLTM == null)
    missing.push("Enter your yearly cash flow (step 2)");
  if (listing.askingPrice == null || listing.askingPrice <= 0)
    missing.push("Set an asking price (step 3)");
  if (
    listing.sellerFinancing &&
    (listing.financingTermMonths == null || listing.financingRate == null)
  )
    missing.push("Fill in your seller financing term and rate (step 3)");
  if (documentsCount < 1)
    missing.push("Upload at least one document, like a P&L (step 4)");
  if (!checklistIsComplete(listing.verificationChecklist))
    missing.push("Complete the verification checklist (step 5)");
  return missing;
}

export interface PublishResult {
  ok: boolean;
  missing: string[];
  status?: Listing["status"];
}

/** Publish a draft. Goes ACTIVE immediately or PENDING review per MODERATION_MODE. */
export async function publishListing(
  listingId: string,
  sellerId: string,
): Promise<PublishResult> {
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, sellerId },
    include: { _count: { select: { documents: true } } },
  });
  if (!listing) throw new Error("Listing not found");
  if (!["DRAFT", "HIDDEN", "PENDING"].includes(listing.status)) {
    return { ok: true, missing: [], status: listing.status };
  }

  const missing = listingCompleteness(listing, listing._count.documents);
  if (missing.length > 0) return { ok: false, missing };

  const status = moderationMode() === "pre" ? "PENDING" : "ACTIVE";
  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      status,
      publishedAt: status === "ACTIVE" ? (listing.publishedAt ?? new Date()) : listing.publishedAt,
      draftStep: 6,
    },
  });
  return { ok: true, missing: [], status };
}

export interface ListingSearchFilters {
  q?: string;
  category?: string;
  state?: string;
  minPrice?: number;
  maxPrice?: number;
  minCashFlow?: number;
  maxCashFlow?: number;
  financing?: boolean;
  maxDaysOnMarket?: number;
  lat?: number;
  lng?: number;
  radiusMiles?: number;
  sort?: "newest" | "price-asc" | "price-desc" | "cashflow-desc";
}

export type ListingSearchResult = Listing & {
  distanceMiles?: number;
  _count: { documents: number };
};

/**
 * Search live listings. Verified-tier listings rank first in the default
 * "newest" sort (paid priority placement). Radius filtering is done in
 * process at MVP scale; move to PostGIS when listing volume grows.
 */
export async function searchListings(
  filters: ListingSearchFilters,
): Promise<ListingSearchResult[]> {
  const where: Prisma.ListingWhereInput = {
    status: { in: ["ACTIVE", "UNDER_CONTRACT"] },
  };

  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
      { category: { contains: filters.q, mode: "insensitive" } },
      { city: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  if (filters.category) where.category = filters.category;
  if (filters.state) where.state = filters.state;
  if (filters.minPrice != null || filters.maxPrice != null) {
    where.askingPrice = {
      ...(filters.minPrice != null ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice != null ? { lte: filters.maxPrice } : {}),
    };
  }
  if (filters.minCashFlow != null || filters.maxCashFlow != null) {
    where.cashFlowLTM = {
      ...(filters.minCashFlow != null ? { gte: filters.minCashFlow } : {}),
      ...(filters.maxCashFlow != null ? { lte: filters.maxCashFlow } : {}),
    };
  }
  if (filters.financing) where.sellerFinancing = true;
  if (filters.maxDaysOnMarket != null) {
    where.publishedAt = {
      gte: new Date(Date.now() - filters.maxDaysOnMarket * 24 * 60 * 60 * 1000),
    };
  }

  const orderBy: Prisma.ListingOrderByWithRelationInput[] =
    filters.sort === "price-asc"
      ? [{ askingPrice: "asc" }]
      : filters.sort === "price-desc"
        ? [{ askingPrice: "desc" }]
        : filters.sort === "cashflow-desc"
          ? [{ cashFlowLTM: "desc" }]
          : [{ tier: "desc" }, { publishedAt: "desc" }];

  const listings = await prisma.listing.findMany({
    where,
    orderBy,
    take: 100,
    include: { _count: { select: { documents: true } } },
  });

  const { lat, lng, radiusMiles } = filters;
  if (lat == null || lng == null) return listings;

  const withDistance = listings.map((l) => ({
    ...l,
    distanceMiles:
      l.lat != null && l.lng != null
        ? Math.round(distanceMiles(lat, lng, l.lat, l.lng))
        : undefined,
  }));

  const filtered =
    radiusMiles != null
      ? withDistance.filter(
          (l) => l.distanceMiles != null && l.distanceMiles <= radiusMiles,
        )
      : withDistance;

  return filtered.sort(
    (a, b) => (a.distanceMiles ?? Infinity) - (b.distanceMiles ?? Infinity),
  );
}
