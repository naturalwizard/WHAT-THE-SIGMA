"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { appUrl } from "@/lib/config";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import {
  dataRoomMessageEmail,
  ndaRequestedEmail,
  ndaSignedBuyerEmail,
  ndaSignedSellerEmail,
} from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { declineNda, hasDataRoomAccess, requestNda, signNda } from "@/lib/services/ndas";
import { dataRoomMessageSchema } from "@/lib/validation";

/** Buyer clicks "Request access" on a listing. */
export async function requestNdaAction(listingId: string): Promise<void> {
  const user = await requireUser();

  const rl = rateLimit(`nda-request:${user.id}`, 20, 60 * 60 * 1000);
  if (!rl.ok) redirect(`/dashboard?error=Too+many+requests.+Please+try+later.`);

  let ndaId: string | null = null;
  let error: string | null = null;
  try {
    const nda = await requestNda(listingId, user.id);
    ndaId = nda.id;
    if (nda.status === "REQUESTED") {
      await sendEmail(
        ndaRequestedEmail(
          nda.listing.seller.email,
          user.name ?? user.email,
          nda.listing.title,
        ),
      );
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }

  if (error || !ndaId) {
    redirect(`/dashboard?error=${encodeURIComponent(error ?? "Something went wrong")}`);
  }
  redirect(`/ndas/${ndaId}/sign`);
}

/** Buyer signs the NDA on the review page. */
export async function signNdaAction(ndaId: string, formData: FormData): Promise<void> {
  const user = await requireUser();
  const signerName = String(formData.get("signerName") ?? "").trim();
  const agreed = formData.get("agree") === "on";

  if (!agreed) {
    redirect(`/ndas/${ndaId}/sign?error=Please+check+the+agreement+box`);
  }
  if (signerName.length < 3) {
    redirect(`/ndas/${ndaId}/sign?error=Please+type+your+full+legal+name`);
  }

  let listingId: string | null = null;
  let error: string | null = null;
  try {
    const nda = await signNda(ndaId, user.id, signerName);
    listingId = nda.listingId;
    await sendEmail(
      ndaSignedSellerEmail(nda.listing.seller.email, signerName, nda.listing.title),
    );
    await sendEmail(
      ndaSignedBuyerEmail(
        nda.buyer.email,
        nda.listing.title,
        `${appUrl()}/data-room/${nda.listingId}`,
      ),
    );
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }

  if (error || !listingId) {
    redirect(`/ndas/${ndaId}/sign?error=${encodeURIComponent(error ?? "Something went wrong")}`);
  }
  revalidatePath(`/data-room/${listingId}`);
  redirect(`/data-room/${listingId}?signed=1`);
}

/** Seller declines an access request. */
export async function declineNdaAction(ndaId: string): Promise<void> {
  const user = await requireUser();
  let error: string | null = null;
  try {
    await declineNda(ndaId, user.id, user.role === "ADMIN");
  } catch (e) {
    error = e instanceof Error ? e.message : "Something went wrong";
  }
  revalidatePath("/dashboard");
  redirect(error ? `/dashboard?error=${encodeURIComponent(error)}` : "/dashboard");
}

/** Buyer messages the seller from inside the data room. */
export async function sendDataRoomMessage(
  listingId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser();

  const allowed = await hasDataRoomAccess(listingId, user);
  if (!allowed) redirect(`/listings?error=Sign+the+NDA+first`);

  const rl = rateLimit(`dr-message:${user.id}`, 10, 60 * 60 * 1000);
  if (!rl.ok) {
    redirect(`/data-room/${listingId}?error=Too+many+messages.+Please+try+later.`);
  }

  const parsed = dataRoomMessageSchema.safeParse({
    subject: formData.get("subject"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    redirect(`/data-room/${listingId}?error=Please+write+a+subject+and+a+message`);
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: { seller: true },
  });
  if (!listing) redirect("/listings");

  await sendEmail(
    dataRoomMessageEmail(
      listing.seller.email,
      user.name ?? "A buyer",
      user.email,
      listing.title,
      parsed.data.subject,
      parsed.data.message,
    ),
  );
  redirect(`/data-room/${listingId}?sent=1`);
}
