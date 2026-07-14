"use server";

import type { DocumentType, Prisma, User } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { adminEmail, moderationMode } from "@/lib/config";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { listingSubmittedEmail } from "@/lib/email/templates";
import { publishListing, createDraftListing } from "@/lib/services/listings";
import { uniqueSlug } from "@/lib/slug";
import { buildStorageKey, putFile } from "@/lib/storage";
import {
  basicsSchema,
  financialsSchema,
  termsSchema,
  verificationSchema,
} from "@/lib/validation";

async function getOwnedListing(listingId: string, user: User) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) redirect("/dashboard?error=Listing+not+found");
  if (listing.sellerId !== user.id && user.role !== "ADMIN") {
    redirect("/dashboard?error=You+do+not+own+that+listing");
  }
  return listing;
}

function editUrl(listingId: string, step: number, extra?: string): string {
  return `/sell/listings/${listingId}/edit?step=${step}${extra ?? ""}`;
}

export async function createListingDraftAction(): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await createDraftListing(user.id);
  redirect(editUrl(listing.id, 1));
}

export async function saveBasics(listingId: string, formData: FormData): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);

  const parsed = basicsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    redirect(editUrl(listingId, 1, "&error=Please+check+the+form+fields"));
  }
  const d = parsed.data;

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      title: d.title ?? listing.title,
      slug:
        d.title && listing.slug.startsWith("my-business-")
          ? uniqueSlug(d.title)
          : listing.slug,
      category: d.category ?? listing.category,
      description: d.description,
      reasonForSelling: d.reasonForSelling,
      yearFounded: d.yearFounded,
      employees: d.employees,
      hours: d.hours,
      address: d.address,
      city: d.city,
      state: d.state,
      zip: d.zip,
      draftStep: Math.max(listing.draftStep, 2),
    },
  });
  revalidatePath(editUrl(listingId, 1));
  redirect(editUrl(listingId, 2, "&saved=1"));
}

export async function saveFinancials(
  listingId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);

  const parsed = financialsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    redirect(editUrl(listingId, 2, "&error=Please+enter+numbers+only+in+the+money+fields"));
  }
  const d = parsed.data;

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      revenueLTM: d.revenueLTM,
      cashFlowLTM: d.cashFlowLTM,
      growthTrend: d.growthTrend,
      seasonality: d.seasonality,
      draftStep: Math.max(listing.draftStep, 3),
    },
  });
  redirect(editUrl(listingId, 3, "&saved=1"));
}

export async function saveTerms(listingId: string, formData: FormData): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);

  const parsed = termsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    redirect(editUrl(listingId, 3, "&error=Please+check+the+deal+term+fields"));
  }
  const d = parsed.data;

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      askingPrice: d.askingPrice,
      downPaymentDesired: d.downPaymentDesired,
      sellerFinancing: d.sellerFinancing,
      financingTermMonths: d.sellerFinancing ? d.financingTermMonths : null,
      financingRate: d.sellerFinancing ? d.financingRate : null,
      contingencies: d.contingencies,
      draftStep: Math.max(listing.draftStep, 4),
    },
  });
  redirect(editUrl(listingId, 4, "&saved=1"));
}

const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "text/csv": ".csv",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
};
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const DOC_TYPES: DocumentType[] = ["PANDL", "BANK_STATEMENT", "TAX_SUMMARY", "OTHER"];

export async function uploadListingDocument(
  listingId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);

  const file = formData.get("file");
  const rawType = String(formData.get("type") ?? "OTHER");
  const docType = (DOC_TYPES.includes(rawType as DocumentType)
    ? rawType
    : "OTHER") as DocumentType;

  if (!(file instanceof File) || file.size === 0) {
    redirect(editUrl(listingId, 4, "&error=Please+choose+a+file+first"));
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    redirect(editUrl(listingId, 4, "&error=Files+must+be+10+MB+or+smaller"));
  }
  if (!ALLOWED_UPLOAD_TYPES[file.type]) {
    redirect(
      editUrl(listingId, 4, "&error=Please+upload+a+PDF,+image,+or+spreadsheet"),
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const key = buildStorageKey(`listings/${listing.id}`, file.name);
  await putFile(key, bytes, file.type);

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      draftStep: Math.max(listing.draftStep, 5),
      documents: {
        create: {
          type: docType,
          url: key,
          name: file.name.slice(0, 200),
          sizeBytes: file.size,
        },
      },
    },
  });
  revalidatePath(editUrl(listingId, 4));
  redirect(editUrl(listingId, 4, "&saved=1"));
}

export async function deleteListingDocument(
  listingId: string,
  documentId: string,
): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  await getOwnedListing(listingId, user);
  await prisma.listingDocument.deleteMany({
    where: { id: documentId, listingId },
  });
  revalidatePath(editUrl(listingId, 4));
  redirect(editUrl(listingId, 4));
}

export async function saveVerification(
  listingId: string,
  formData: FormData,
): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);

  const parsed = verificationSchema.safeParse(Object.fromEntries(formData));
  const checklist = parsed.success
    ? parsed.data
    : { identity: false, ownership: false, compliance: false };

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      verificationChecklist: checklist as unknown as Prisma.InputJsonValue,
      draftStep: Math.max(listing.draftStep, 6),
    },
  });
  redirect(editUrl(listingId, 6, "&saved=1"));
}

export async function publishListingAction(listingId: string): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);

  const result = await publishListing(listing.id, listing.sellerId);
  if (!result.ok) {
    const msg = encodeURIComponent(result.missing.join("|"));
    redirect(editUrl(listingId, 6, `&missing=${msg}`));
  }

  const pending = result.status === "PENDING";
  await sendEmail(listingSubmittedEmail(user.email, listing.title, pending));
  if (moderationMode() === "pre") {
    await sendEmail({
      to: adminEmail(),
      subject: `Listing pending review: ${listing.title}`,
      text: `A seller submitted "${listing.title}" for review. Approve or flag it in the admin dashboard.`,
    });
  }
  revalidatePath("/listings");
  redirect(`/sell/listings/${listingId}?published=1`);
}

/** Seller can temporarily hide a live listing, or bring it back. */
export async function setListingVisibility(
  listingId: string,
  hide: boolean,
): Promise<void> {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await getOwnedListing(listingId, user);
  if (hide && listing.status === "ACTIVE") {
    await prisma.listing.update({
      where: { id: listing.id },
      data: { status: "HIDDEN" },
    });
  } else if (!hide && listing.status === "HIDDEN") {
    await prisma.listing.update({
      where: { id: listing.id },
      data: { status: "ACTIVE" },
    });
  }
  revalidatePath(`/sell/listings/${listingId}`);
  redirect(`/sell/listings/${listingId}`);
}
