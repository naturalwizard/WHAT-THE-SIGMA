import { NextResponse, type NextRequest } from "next/server";
import { readLocal, verifyLocalSignature } from "@/lib/storage";

export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".csv": "text/csv",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/**
 * Serves files from local storage (dev default), mirroring S3 presigned URL
 * semantics: the HMAC signature + expiry issued by getSignedDownloadUrl()
 * is the sole access token, and it is only issued after an access check.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { key: string[] } },
) {
  const key = params.key.map(decodeURIComponent).join("/");
  const expires = Number(req.nextUrl.searchParams.get("expires"));
  const sig = req.nextUrl.searchParams.get("sig") ?? "";

  if (!verifyLocalSignature(key, expires, sig)) {
    return NextResponse.json(
      { error: "This link has expired. Please go back and click the document again." },
      { status: 403 },
    );
  }

  try {
    const data = await readLocal(key);
    const ext = key.slice(key.lastIndexOf(".")).toLowerCase();
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": CONTENT_TYPES[ext] ?? "application/octet-stream",
        "Content-Length": String(data.byteLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
