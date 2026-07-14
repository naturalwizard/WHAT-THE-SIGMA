/**
 * Simple trust score for listings, based on verification completeness.
 * Not a credit score - just a nudge toward complete, verified listings.
 */

export interface TrustInput {
  documentsCount: number;
  anyDocumentVerified: boolean;
  checklistComplete: boolean;
  listingVerified: boolean;
  sellerVerified: boolean;
  financingTermsComplete: boolean;
}

export interface TrustBadge {
  label: string;
  earned: boolean;
}

export function checklistIsComplete(checklist: unknown): boolean {
  if (!checklist || typeof checklist !== "object") return false;
  const c = checklist as Record<string, unknown>;
  return Boolean(c.identity) && Boolean(c.ownership) && Boolean(c.compliance);
}

export function trustScore(input: TrustInput): number {
  let score = 0;
  if (input.documentsCount >= 1) score += 10;
  if (input.documentsCount >= 3) score += 10;
  if (input.anyDocumentVerified) score += 15;
  if (input.checklistComplete) score += 15;
  if (input.listingVerified) score += 30;
  if (input.sellerVerified) score += 10;
  if (input.financingTermsComplete) score += 10;
  return Math.min(100, score);
}

export function trustBadges(input: TrustInput): TrustBadge[] {
  return [
    { label: "Verified listing", earned: input.listingVerified },
    { label: "Verified owner", earned: input.sellerVerified },
    { label: "Documents on file", earned: input.documentsCount >= 1 },
    { label: "Documents reviewed", earned: input.anyDocumentVerified },
    { label: "Seller financing offered", earned: input.financingTermsComplete },
  ];
}
