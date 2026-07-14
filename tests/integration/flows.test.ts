/**
 * Integration tests for the critical marketplace flows:
 *   create/publish listing -> request & sign NDA -> create/send/sign LOI -> deal room.
 *
 * Requires a reachable PostgreSQL at DATABASE_URL with migrations applied
 * (e.g. `docker compose up -d db && npx prisma migrate deploy`).
 * When the database is unreachable the suite skips instead of failing,
 * so `npm test` stays green in environments without Postgres.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

process.env.STORAGE_DRIVER = "local";
process.env.LOCAL_STORAGE_DIR = mkdtempSync(path.join(tmpdir(), "msh-test-"));
process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET ?? "integration-test-secret";
process.env.MODERATION_MODE = "post";

import { prisma } from "@/lib/db";
import { readLocal } from "@/lib/storage";
import {
  createDraftListing,
  listingCompleteness,
  publishListing,
  searchListings,
} from "@/lib/services/listings";
import { requestNda, signNda, hasDataRoomAccess } from "@/lib/services/ndas";
import { createLoi, sendLoi, signLoi } from "@/lib/services/lois";
import { advanceDealStage, toggleDealTask } from "@/lib/services/deals";
import { parseTasks } from "@/lib/deal-tasks";

let dbUp = false;
const runId = `it-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const email = (who: string) => `${who}-${runId}@integration.test`;

async function checkDb(): Promise<boolean> {
  try {
    const probe = new PrismaClient();
    await probe.$queryRaw`SELECT 1`;
    await probe.$disconnect();
    return true;
  } catch {
    return false;
  }
}

beforeAll(async () => {
  dbUp = await checkDb();
  if (!dbUp) {
    console.warn(
      "[integration] DATABASE_URL is not reachable - skipping integration tests",
    );
  }
});

afterAll(async () => {
  if (dbUp) {
    await prisma.user.deleteMany({
      where: { email: { endsWith: "@integration.test" } },
    });
  }
  await prisma.$disconnect();
});

describe.sequential("listing -> NDA -> LOI -> deal room", () => {
  let sellerId: string;
  let buyerId: string;
  let listingId: string;
  let ndaId: string;
  let loiId: string;
  let dealRoomId: string;

  it("creates seller/buyer accounts and a draft listing", async (ctx) => {
    if (!dbUp) return ctx.skip();

    const seller = await prisma.user.create({
      data: { email: email("seller"), name: "Test Seller", role: "SELLER" },
    });
    const buyer = await prisma.user.create({
      data: { email: email("buyer"), name: "Test Buyer", role: "BUYER" },
    });
    sellerId = seller.id;
    buyerId = buyer.id;

    const draft = await createDraftListing(sellerId);
    listingId = draft.id;
    expect(draft.status).toBe("DRAFT");
    expect(draft.slug).toMatch(/^my-business-/);
  });

  it("refuses to publish an incomplete listing, then publishes a complete one", async (ctx) => {
    if (!dbUp) return ctx.skip();

    const early = await publishListing(listingId, sellerId);
    expect(early.ok).toBe(false);
    expect(early.missing.length).toBeGreaterThan(0);

    await prisma.listing.update({
      where: { id: listingId },
      data: {
        title: "Integration Test Plumbing Co",
        category: "Plumbing",
        description:
          "A long-established plumbing company used by the integration test suite to walk the full flow.",
        city: "Columbus",
        state: "OH",
        zip: "43204",
        revenueLTM: 800_000,
        cashFlowLTM: 160_000,
        askingPrice: 400_000,
        downPaymentDesired: 100_000,
        sellerFinancing: true,
        financingTermMonths: 72,
        financingRate: 7,
        verificationChecklist: { identity: true, ownership: true, compliance: true },
        documents: {
          create: { type: "PANDL", url: "test/fake.pdf", name: "fake.pdf" },
        },
      },
    });

    const listing = await prisma.listing.findUniqueOrThrow({ where: { id: listingId } });
    expect(listingCompleteness(listing, 1)).toHaveLength(0);

    const result = await publishListing(listingId, sellerId);
    expect(result.ok).toBe(true);
    expect(result.status).toBe("ACTIVE");

    const results = await searchListings({ q: "Integration Test Plumbing" });
    expect(results.some((l) => l.id === listingId)).toBe(true);
  });

  it("lets a buyer request and sign the NDA, unlocking the data room", async (ctx) => {
    if (!dbUp) return ctx.skip();

    expect(await hasDataRoomAccess(listingId, { id: buyerId, role: "BUYER" })).toBe(false);

    const nda = await requestNda(listingId, buyerId);
    ndaId = nda.id;
    expect(nda.status).toBe("REQUESTED");

    // Requesting twice is idempotent (unique per listing+buyer).
    const again = await requestNda(listingId, buyerId);
    expect(again.id).toBe(nda.id);

    // The seller cannot request their own listing.
    await expect(requestNda(listingId, sellerId)).rejects.toThrow(/own listing/);

    const signed = await signNda(ndaId, buyerId, "Test Buyer");
    expect(signed.status).toBe("SIGNED");
    expect(signed.signedPdfUrl).toBeTruthy();

    // The stored NDA is a real PDF in private storage.
    const bytes = await readLocal(signed.signedPdfUrl!);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");

    expect(await hasDataRoomAccess(listingId, { id: buyerId, role: "BUYER" })).toBe(true);
  });

  it("walks an LOI from draft to signed and opens a deal room", async (ctx) => {
    if (!dbUp) return ctx.skip();

    const loi = await createLoi(listingId, buyerId, {
      price: 380_000,
      structure: "ASSET",
      downPayment: 95_000,
      financingTermMonths: 72,
      financingRate: 7,
      contingencies: ["Buyer reviews the full books and records (due diligence)"],
      timelineNotes: "Close in 90 days.",
    });
    loiId = loi.id;
    expect(loi.status).toBe("DRAFT");

    await sendLoi(loiId, buyerId);

    const buyerSign = await signLoi(loiId, buyerId, "Test Buyer");
    expect(buyerSign.bothSigned).toBe(false);
    expect(buyerSign.loi.status).toBe("SENT");

    const sellerSign = await signLoi(loiId, sellerId, "Test Seller");
    expect(sellerSign.bothSigned).toBe(true);
    expect(sellerSign.loi.status).toBe("SIGNED");
    expect(sellerSign.loi.signedPdfUrl).toBeTruthy();
    expect(sellerSign.dealRoom).not.toBeNull();
    dealRoomId = sellerSign.dealRoom!.id;

    const listing = await prisma.listing.findUniqueOrThrow({ where: { id: listingId } });
    expect(listing.status).toBe("UNDER_CONTRACT");
  });

  it("enforces checklist completion before advancing deal stages", async (ctx) => {
    if (!dbUp) return ctx.skip();

    const buyer = { id: buyerId, role: "BUYER" };

    // OPEN -> DUE_DILIGENCE has no gate.
    const step1 = await advanceDealStage(dealRoomId, buyer);
    expect(step1.deal.status).toBe("DUE_DILIGENCE");

    // DUE_DILIGENCE is gated on its checklist.
    const blocked = await advanceDealStage(dealRoomId, buyer);
    expect(blocked.blockedBy.length).toBeGreaterThan(0);
    expect(blocked.deal.status).toBe("DUE_DILIGENCE");

    const deal = await prisma.dealRoom.findUniqueOrThrow({ where: { id: dealRoomId } });
    for (const task of parseTasks(deal.tasks).filter((t) => t.phase === "DUE_DILIGENCE")) {
      await toggleDealTask(dealRoomId, buyer, task.id, true);
    }

    const step2 = await advanceDealStage(dealRoomId, buyer);
    expect(step2.blockedBy).toHaveLength(0);
    expect(step2.deal.status).toBe("ESCROW");

    // A stranger cannot touch the deal.
    const stranger = await prisma.user.create({
      data: { email: email("stranger"), role: "BUYER" },
    });
    await expect(
      toggleDealTask(dealRoomId, { id: stranger.id, role: "BUYER" }, "es-open", true),
    ).rejects.toThrow(/not part of this deal/);
  });
});
