import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSignedDownloadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Signed LOI PDF - available to both parties and admins. */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const loi = await prisma.lOI.findUnique({ where: { id: params.id } });
  if (!loi?.signedPdfUrl) {
    return NextResponse.json({ error: "No signed PDF yet" }, { status: 404 });
  }

  const allowed =
    user.role === "ADMIN" || loi.buyerId === user.id || loi.sellerId === user.id;
  if (!allowed) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const url = await getSignedDownloadUrl(loi.signedPdfUrl, `loi-${loi.id}.pdf`);
  return NextResponse.redirect(url, { status: 302 });
}
