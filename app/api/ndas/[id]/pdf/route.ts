import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSignedDownloadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Signed NDA PDF - available to the buyer who signed, the seller, and admins. */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const nda = await prisma.nDA.findUnique({
    where: { id: params.id },
    include: { listing: { select: { sellerId: true } } },
  });
  if (!nda?.signedPdfUrl) {
    return NextResponse.json({ error: "No signed PDF yet" }, { status: 404 });
  }

  const allowed =
    user.role === "ADMIN" ||
    nda.buyerId === user.id ||
    nda.listing.sellerId === user.id;
  if (!allowed) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const url = await getSignedDownloadUrl(nda.signedPdfUrl, `nda-${nda.id}.pdf`);
  return NextResponse.redirect(url, { status: 302 });
}
