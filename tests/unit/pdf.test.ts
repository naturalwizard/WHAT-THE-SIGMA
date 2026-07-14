import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { generateLoiPdf } from "@/lib/pdf/loi";
import { generateNdaPdf } from "@/lib/pdf/nda";

function isPdf(bytes: Uint8Array): boolean {
  return String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
}

describe("generateNdaPdf", () => {
  it("produces a loadable PDF with at least one page", async () => {
    const bytes = await generateNdaPdf({
      listingTitle: "Established HVAC company - 24 years",
      businessLocation: "Dayton, OH",
      sellerName: "Margaret Chen",
      buyerName: "David Okafor",
      buyerEmail: "buyer@example.com",
      signedAt: new Date("2026-07-01T12:00:00Z"),
    });
    expect(isPdf(bytes)).toBe(true);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(doc.getTitle()).toContain("NDA");
  });
});

describe("generateLoiPdf", () => {
  const base = {
    listingTitle: "Corner laundromat",
    businessLocation: "Columbus, OH",
    sellerName: "Walter Briggs",
    buyerName: "Priya Raman",
    price: 349_000,
    structure: "ASSET" as const,
    downPayment: 90_000,
    financingTermMonths: 72,
    financingRate: 8,
    contingencies: [
      "Buyer reviews the full books and records (due diligence)",
      "Lease is transferred or renewed on acceptable terms",
    ],
    timelineNotes: "Close within 90 days.",
  };

  it("produces a loadable PDF for a financed offer", async () => {
    const bytes = await generateLoiPdf({
      ...base,
      buyerSignName: "Priya Raman",
      buyerSignedAt: new Date(),
      sellerSignName: "Walter Briggs",
      sellerSignedAt: new Date(),
    });
    expect(isPdf(bytes)).toBe(true);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it("handles all-cash offers and long content without breaking", async () => {
    const bytes = await generateLoiPdf({
      ...base,
      downPayment: 349_000,
      financingTermMonths: null,
      financingRate: null,
      contingencies: Array.from(
        { length: 15 },
        (_, i) => `Additional condition number ${i + 1} with a reasonably long explanation attached to it so lines wrap`,
      ),
      timelineNotes: "A ".repeat(600),
    });
    const doc = await PDFDocument.load(bytes);
    // Long content must paginate rather than overflow.
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(2);
  });
});
