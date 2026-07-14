import type { DealRoom, LOI, Prisma } from "@prisma/client";
import { successFeePercent } from "../config";
import {
  buildDefaultTasks,
  nextStage,
  parseTasks,
  phaseForStatus,
} from "../deal-tasks";
import { prisma } from "../db";

export async function createDealRoomForLoi(loi: LOI): Promise<DealRoom> {
  const existing = await prisma.dealRoom.findUnique({ where: { loiId: loi.id } });
  if (existing) return existing;
  return prisma.dealRoom.create({
    data: {
      listingId: loi.listingId,
      loiId: loi.id,
      buyerId: loi.buyerId,
      sellerId: loi.sellerId,
      status: "OPEN",
      tasks: buildDefaultTasks() as unknown as Prisma.InputJsonValue,
    },
  });
}

function assertParticipant(
  deal: DealRoom,
  user: { id: string; role: string },
): void {
  if (user.role === "ADMIN") return;
  if (deal.buyerId !== user.id && deal.sellerId !== user.id) {
    throw new Error("You are not part of this deal");
  }
}

export async function getDealForUser(
  dealId: string,
  user: { id: string; role: string },
) {
  const deal = await prisma.dealRoom.findUnique({
    where: { id: dealId },
    include: {
      listing: true,
      loi: true,
      buyer: true,
      seller: true,
    },
  });
  if (!deal) return null;
  assertParticipant(deal, user);
  return deal;
}

export async function toggleDealTask(
  dealId: string,
  user: { id: string; role: string },
  taskId: string,
  done: boolean,
): Promise<DealRoom> {
  const deal = await prisma.dealRoom.findUnique({ where: { id: dealId } });
  if (!deal) throw new Error("Deal not found");
  assertParticipant(deal, user);
  if (deal.status === "CLOSED") throw new Error("This deal is closed");

  const tasks = parseTasks(deal.tasks).map((t) =>
    t.id === taskId
      ? { ...t, done, doneAt: done ? new Date().toISOString() : null }
      : t,
  );
  return prisma.dealRoom.update({
    where: { id: dealId },
    data: { tasks: tasks as unknown as Prisma.InputJsonValue },
  });
}

export interface AdvanceResult {
  deal: DealRoom;
  blockedBy: string[];
}

/** Move to the next stage once the current stage's checklist is complete. */
export async function advanceDealStage(
  dealId: string,
  user: { id: string; role: string },
): Promise<AdvanceResult> {
  const deal = await prisma.dealRoom.findUnique({ where: { id: dealId } });
  if (!deal) throw new Error("Deal not found");
  assertParticipant(deal, user);

  const next = nextStage(deal.status);
  if (!next) return { deal, blockedBy: [] };

  const phase = phaseForStatus(deal.status);
  if (phase) {
    const unfinished = parseTasks(deal.tasks)
      .filter((t) => t.phase === phase && !t.done)
      .map((t) => t.title);
    if (unfinished.length > 0) return { deal, blockedBy: unfinished };
  }

  const updated = await prisma.dealRoom.update({
    where: { id: dealId },
    data: { status: next },
  });

  if (next === "CLOSED") {
    await finalizeSale(updated);
  }

  return { deal: updated, blockedBy: [] };
}

/** Mark the listing sold and record the (placeholder) success fee. */
async function finalizeSale(deal: DealRoom): Promise<void> {
  await prisma.listing.update({
    where: { id: deal.listingId },
    data: { status: "SOLD" },
  });

  const feePct = successFeePercent();
  if (feePct > 0 && deal.loiId) {
    const loi = await prisma.lOI.findUnique({ where: { id: deal.loiId } });
    if (loi) {
      await prisma.payment.create({
        data: {
          userId: deal.sellerId,
          listingId: deal.listingId,
          type: "SUCCESS_FEE",
          amountCents: Math.round(loi.price * 100 * (feePct / 100)),
          status: "INITIATED",
        },
      });
    }
  }
}

/** End a deal early; the listing goes back on the market. */
export async function cancelDeal(
  dealId: string,
  user: { id: string; role: string },
): Promise<DealRoom> {
  const deal = await prisma.dealRoom.findUnique({ where: { id: dealId } });
  if (!deal) throw new Error("Deal not found");
  assertParticipant(deal, user);
  if (deal.status === "CLOSED") throw new Error("This deal is already closed");

  const [updated] = await prisma.$transaction([
    prisma.dealRoom.update({
      where: { id: dealId },
      data: { status: "CLOSED", notes: appendNote(deal.notes, "Deal ended before closing.") },
    }),
    prisma.listing.update({
      where: { id: deal.listingId },
      data: { status: "ACTIVE" },
    }),
  ]);
  return updated;
}

function appendNote(existing: string | null, note: string): string {
  return existing ? `${existing}\n\n${note}` : note;
}

export async function saveDealNotes(
  dealId: string,
  user: { id: string; role: string },
  notes: string,
): Promise<DealRoom> {
  const deal = await prisma.dealRoom.findUnique({ where: { id: dealId } });
  if (!deal) throw new Error("Deal not found");
  assertParticipant(deal, user);
  return prisma.dealRoom.update({
    where: { id: dealId },
    data: { notes: notes.slice(0, 10_000) },
  });
}
