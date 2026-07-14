"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { DEAL_STAGE_LABELS } from "@/lib/deal-tasks";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { dealStageEmail } from "@/lib/email/templates";
import {
  advanceDealStage,
  cancelDeal,
  saveDealNotes,
  toggleDealTask,
} from "@/lib/services/deals";

export interface ToggleTaskResult {
  ok: boolean;
  error?: string;
}

/** Check/uncheck a checklist item (called from the client checklist). */
export async function toggleTaskAction(
  dealId: string,
  taskId: string,
  done: boolean,
): Promise<ToggleTaskResult> {
  const user = await requireUser();
  try {
    await toggleDealTask(dealId, user, taskId, done);
    revalidatePath(`/deals/${dealId}`);
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Something went wrong",
    };
  }
}

export async function advanceStageAction(dealId: string): Promise<void> {
  const user = await requireUser();
  let error: string | null = null;
  try {
    const result = await advanceDealStage(dealId, user);
    if (result.blockedBy.length > 0) {
      error = `Finish these first: ${result.blockedBy.slice(0, 3).join("; ")}${
        result.blockedBy.length > 3 ? "…" : ""
      }`;
    } else {
      const deal = await prisma.dealRoom.findUnique({
        where: { id: dealId },
        include: { listing: true, buyer: true, seller: true },
      });
      if (deal) {
        const label = DEAL_STAGE_LABELS[deal.status];
        const url = `${appUrl()}/deals/${deal.id}`;
        await sendEmail(dealStageEmail(deal.buyer.email, deal.listing.title, label, url));
        await sendEmail(dealStageEmail(deal.seller.email, deal.listing.title, label, url));
      }
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath(`/deals/${dealId}`);
  redirect(
    error ? `/deals/${dealId}?error=${encodeURIComponent(error)}` : `/deals/${dealId}`,
  );
}

export async function saveNotesAction(dealId: string, formData: FormData): Promise<void> {
  const user = await requireUser();
  const notes = String(formData.get("notes") ?? "");
  let error: string | null = null;
  try {
    await saveDealNotes(dealId, user, notes);
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath(`/deals/${dealId}`);
  redirect(
    error
      ? `/deals/${dealId}?error=${encodeURIComponent(error)}`
      : `/deals/${dealId}?saved=1`,
  );
}

/** End the deal early - the listing goes back on the market. */
export async function cancelDealAction(dealId: string): Promise<void> {
  const user = await requireUser();
  let error: string | null = null;
  try {
    await cancelDeal(dealId, user);
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath(`/deals/${dealId}`);
  redirect(
    error ? `/deals/${dealId}?error=${encodeURIComponent(error)}` : `/deals/${dealId}`,
  );
}
