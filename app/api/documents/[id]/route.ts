import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasDataRoomAccess } from "@/lib/services/ndas";
import { getSignedDownloadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Gatekeeper for private documents:
 * only the listing owner, an admin, or a buyer with a SIGNED NDA
 * receives a short-lived signed URL.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  }

  const doc = await prisma.listingDocument.findUnique({
    where: { id: params.id },
  });
  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const allowed = await hasDataRoomAccess(doc.listingId, user);
  if (!allowed) {
    return NextResponse.json(
      { error: "Sign the NDA to view documents for this listing" },
      { status: 403 },
    );
  }

  const url = await getSignedDownloadUrl(doc.url, doc.name ?? undefined);
  return NextResponse.redirect(url, { status: 302 });
}
