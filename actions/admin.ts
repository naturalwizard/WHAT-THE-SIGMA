"use server";

import type { NoteSeverity, Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { listingApprovedEmail } from "@/lib/email/templates";

/** Approve a pending listing so it goes live. */
export async function approveListing(listingId: string): Promise<void> {
  const admin = await requireUser("ADMIN");
  const listing = await prisma.listing.update({
    where: { id: listingId },
    data: { status: "ACTIVE", publishedAt: new Date() },
    include: { seller: true },
  });
  await logAudit(admin.id, "listing.approve", { type: "Listing", id: listingId });
  await sendEmail(listingApprovedEmail(listing.seller.email, listing.title));
  revalidatePath("/admin/listings");
  redirect("/admin/listings");
}

/** Hide a listing from buyers (moderation) or restore it. */
export async function setListingHidden(
  listingId: string,
  hidden: boolean,
): Promise<void> {
  const admin = await requireUser("ADMIN");
  await prisma.listing.update({
    where: { id: listingId },
    data: { status: hidden ? "HIDDEN" : "ACTIVE" },
  });
  await logAudit(admin.id, hidden ? "listing.hide" : "listing.unhide", {
    type: "Listing",
    id: listingId,
  });
  revalidatePath("/admin/listings");
  redirect("/admin/listings");
}

/** Grant or remove the "Verified" trust badge after document review. */
export async function setListingVerified(
  listingId: string,
  verified: boolean,
): Promise<void> {
  const admin = await requireUser("ADMIN");
  await prisma.listing.update({
    where: { id: listingId },
    data: { verified },
  });
  await logAudit(admin.id, verified ? "listing.verify" : "listing.unverify", {
    type: "Listing",
    id: listingId,
  });
  revalidatePath("/admin/listings");
  redirect(`/admin/listings/${listingId}`);
}

export async function setDocumentVerified(
  listingId: string,
  documentId: string,
  verified: boolean,
): Promise<void> {
  const admin = await requireUser("ADMIN");
  await prisma.listingDocument.update({
    where: { id: documentId },
    data: { verified },
  });
  await logAudit(admin.id, verified ? "document.verify" : "document.unverify", {
    type: "ListingDocument",
    id: documentId,
  });
  revalidatePath(`/admin/listings/${listingId}`);
  redirect(`/admin/listings/${listingId}`);
}

export async function addAdminNote(formData: FormData): Promise<void> {
  const admin = await requireUser("ADMIN");
  const content = String(formData.get("content") ?? "").trim();
  const listingId = String(formData.get("listingId") ?? "") || null;
  const userId = String(formData.get("userId") ?? "") || null;
  const rawSeverity = String(formData.get("severity") ?? "INFO");
  const severity = (["INFO", "WARNING", "BLOCK"].includes(rawSeverity)
    ? rawSeverity
    : "INFO") as NoteSeverity;

  const backTo = listingId
    ? `/admin/listings/${listingId}`
    : userId
      ? "/admin/users"
      : "/admin";

  if (content.length < 2) redirect(`${backTo}?error=Note+content+is+required`);

  await prisma.adminNote.create({
    data: { content, severity, listingId, userId, authorId: admin.id },
  });
  await logAudit(admin.id, "note.add", {
    type: listingId ? "Listing" : "User",
    id: listingId ?? userId ?? "unknown",
  });

  // A BLOCK note on a listing also hides it from buyers.
  if (severity === "BLOCK" && listingId) {
    await prisma.listing.update({
      where: { id: listingId },
      data: { status: "HIDDEN" },
    });
    await logAudit(admin.id, "listing.hide", { type: "Listing", id: listingId });
  }

  revalidatePath(backTo);
  redirect(backTo);
}

export async function setUserRole(userId: string, role: Role): Promise<void> {
  const admin = await requireUser("ADMIN");
  if (userId === admin.id) redirect("/admin/users?error=You+cannot+change+your+own+role");
  await prisma.user.update({ where: { id: userId }, data: { role } });
  await logAudit(admin.id, `user.role.${role.toLowerCase()}`, {
    type: "User",
    id: userId,
  });
  revalidatePath("/admin/users");
  redirect("/admin/users");
}

export async function resolveConciergeRequest(requestId: string): Promise<void> {
  const admin = await requireUser("ADMIN");
  await prisma.conciergeRequest.update({
    where: { id: requestId },
    data: { status: "DONE" },
  });
  await logAudit(admin.id, "concierge.resolve", {
    type: "ConciergeRequest",
    id: requestId,
  });
  revalidatePath("/admin");
  redirect("/admin");
}
