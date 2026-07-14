"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { sendEmail } from "@/lib/email";
import {
  loiCounterEmail,
  loiReceivedEmail,
  loiSignedEmail,
} from "@/lib/email/templates";
import {
  createLoi,
  declineLoi,
  sendLoi,
  signLoi,
  updateLoiTerms,
  type LoiTerms,
} from "@/lib/services/lois";
import { loiSchema } from "@/lib/validation";

function parseLoiForm(formData: FormData): LoiTerms | null {
  const parsed = loiSchema.safeParse({
    price: formData.get("price"),
    structure: formData.get("structure") ?? "ASSET",
    downPayment: formData.get("downPayment"),
    sellerFinancing: formData.get("sellerFinancing"),
    financingTermMonths: formData.get("financingTermMonths"),
    financingRate: formData.get("financingRate"),
    contingencies: formData.getAll("contingencies").map(String),
    timelineNotes: formData.get("timelineNotes"),
  });
  if (!parsed.success) return null;
  const d = parsed.data;
  return {
    price: d.price,
    structure: d.structure,
    downPayment: d.downPayment ?? 0,
    financingTermMonths: d.sellerFinancing ? (d.financingTermMonths ?? null) : null,
    financingRate: d.sellerFinancing ? (d.financingRate ?? null) : null,
    contingencies: d.contingencies,
    timelineNotes: d.timelineNotes ?? null,
  };
}

/** Buyer drafts an offer from the listing / data room. */
export async function createLoiAction(
  listingSlug: string,
  listingId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const terms = parseLoiForm(formData);
  if (!terms) {
    redirect(
      `/listings/${listingSlug}/loi/new?error=Please+check+the+offer+fields+(price+is+required)`,
    );
  }

  let loiId: string | null = null;
  let error: string | null = null;
  try {
    const loi = await createLoi(listingId, user.id, terms);
    loiId = loi.id;
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  if (error || !loiId) {
    redirect(
      `/listings/${listingSlug}/loi/new?error=${encodeURIComponent(error ?? "Something went wrong")}`,
    );
  }
  redirect(`/loi/${loiId}?created=1`);
}

/** Buyer sends the draft to the seller. */
export async function sendLoiAction(loiId: string): Promise<void> {
  const user = await requireUser();
  let error: string | null = null;
  try {
    const loi = await sendLoi(loiId, user.id);
    await sendEmail(
      loiReceivedEmail(
        loi.seller.email,
        loi.buyer.name ?? "A buyer",
        loi.listing.title,
        `${appUrl()}/loi/${loi.id}`,
      ),
    );
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath(`/loi/${loiId}`);
  redirect(
    error
      ? `/loi/${loiId}?error=${encodeURIComponent(error)}`
      : `/loi/${loiId}?sent=1`,
  );
}

/** Either party proposes different terms (counter-offer). */
export async function counterLoiAction(
  loiId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const terms = parseLoiForm(formData);
  if (!terms) {
    redirect(`/loi/${loiId}?error=Please+check+the+offer+fields`);
  }

  let error: string | null = null;
  try {
    const loi = await updateLoiTerms(loiId, user.id, terms);
    const isSeller = loi.sellerId === user.id;
    if (loi.status === "COUNTER") {
      await sendEmail(
        loiCounterEmail(loi.buyer.email, loi.listing.title, `${appUrl()}/loi/${loi.id}`),
      );
    } else if (loi.status === "SENT" && !isSeller) {
      await sendEmail(
        loiReceivedEmail(
          loi.seller.email,
          loi.buyer.name ?? "A buyer",
          loi.listing.title,
          `${appUrl()}/loi/${loi.id}`,
        ),
      );
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath(`/loi/${loiId}`);
  redirect(
    error
      ? `/loi/${loiId}?error=${encodeURIComponent(error)}`
      : `/loi/${loiId}?updated=1`,
  );
}

/** A party signs; when both have signed the deal room opens. */
export async function signLoiAction(loiId: string, formData: FormData): Promise<void> {
  const user = await requireUser();
  const signName = String(formData.get("signName") ?? "").trim();
  const agreed = formData.get("agree") === "on";

  if (!agreed) redirect(`/loi/${loiId}?error=Please+check+the+agreement+box`);
  if (signName.length < 3) {
    redirect(`/loi/${loiId}?error=Please+type+your+full+legal+name`);
  }

  let error: string | null = null;
  let dealRoomId: string | null = null;
  try {
    const result = await signLoi(loiId, user.id, signName);
    if (result.bothSigned && result.dealRoom) {
      dealRoomId = result.dealRoom.id;
      const url = `${appUrl()}/deals/${result.dealRoom.id}`;
      await sendEmail(loiSignedEmail(result.loi.buyer.email, result.loi.listing.title, url));
      await sendEmail(loiSignedEmail(result.loi.seller.email, result.loi.listing.title, url));
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }

  if (error) redirect(`/loi/${loiId}?error=${encodeURIComponent(error)}`);
  revalidatePath(`/loi/${loiId}`);
  if (dealRoomId) redirect(`/deals/${dealRoomId}?opened=1`);
  redirect(`/loi/${loiId}?signed=1`);
}

export async function declineLoiAction(loiId: string): Promise<void> {
  const user = await requireUser();
  let error: string | null = null;
  try {
    await declineLoi(loiId, user.id);
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath(`/loi/${loiId}`);
  redirect(
    error ? `/loi/${loiId}?error=${encodeURIComponent(error)}` : `/loi/${loiId}`,
  );
}
