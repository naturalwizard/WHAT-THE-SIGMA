import {
  BadgeCheck,
  Download,
  FileText,
  FolderOpen,
  MapPin,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sendDataRoomMessage } from "@/actions/nda";
import { Flash } from "@/components/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, usd } from "@/lib/format";
import { hasDataRoomAccess } from "@/lib/services/ndas";

export const metadata: Metadata = { title: "Data room" };
export const dynamic = "force-dynamic";

const DOC_TYPE_LABELS: Record<string, string> = {
  PANDL: "Profit & loss statement",
  BANK_STATEMENT: "Bank statement",
  TAX_SUMMARY: "Tax summary",
  OTHER: "Other document",
};

export default async function DataRoomPage({
  params,
  searchParams,
}: {
  params: { listingId: string };
  searchParams: { error?: string; sent?: string; signed?: string };
}) {
  const user = await requireUser();
  const allowed = await hasDataRoomAccess(params.listingId, user);
  if (!allowed) redirect(`/listings?error=Sign+the+NDA+to+open+that+data+room`);

  const listing = await prisma.listing.findUnique({
    where: { id: params.listingId },
    include: {
      seller: true,
      documents: { orderBy: { uploadedAt: "desc" } },
    },
  });
  if (!listing) notFound();

  const isOwner = listing.sellerId === user.id;
  const nda = isOwner
    ? null
    : await prisma.nDA.findUnique({
        where: {
          listingId_buyerId: { listingId: listing.id, buyerId: user.id },
        },
      });
  const loi = isOwner
    ? null
    : await prisma.lOI.findUnique({
        where: {
          listingId_buyerId: { listingId: listing.id, buyerId: user.id },
        },
      });

  return (
    <div className="container py-8">
      <Flash
        error={searchParams.error}
        success={
          searchParams.signed === "1"
            ? "NDA signed - you now have full access to this listing."
            : searchParams.sent === "1"
              ? "Message sent to the seller."
              : undefined
        }
      />

      <div className="mt-4 flex items-center gap-3">
        <FolderOpen className="h-10 w-10 text-primary" aria-hidden="true" />
        <div>
          <h1 className="text-3xl font-bold">Data room</h1>
          <p className="text-lg text-muted-foreground">
            <Link
              href={`/listings/${listing.slug}`}
              className="text-primary underline"
            >
              {listing.title}
            </Link>{" "}
            · full details, unlocked by your NDA
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Private business details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-base text-muted-foreground">Exact location</dt>
                  <dd className="flex items-center gap-1 text-lg font-semibold">
                    <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
                    {[listing.address, listing.city, listing.state, listing.zip]
                      .filter(Boolean)
                      .join(", ") || "Ask the seller"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base text-muted-foreground">Owner</dt>
                  <dd className="text-lg font-semibold">
                    {listing.seller.name ?? "Provided after contact"}
                  </dd>
                </div>
                <div>
                  <dt className="text-base text-muted-foreground">Yearly revenue</dt>
                  <dd className="text-lg font-semibold">{usd(listing.revenueLTM)}</dd>
                </div>
                <div>
                  <dt className="text-base text-muted-foreground">Yearly cash flow</dt>
                  <dd className="text-lg font-semibold">{usd(listing.cashFlowLTM)}</dd>
                </div>
                {listing.seasonality && (
                  <div className="sm:col-span-2">
                    <dt className="text-base text-muted-foreground">Seasonality</dt>
                    <dd className="text-base">{listing.seasonality}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
            </CardHeader>
            <CardContent>
              {listing.documents.length === 0 ? (
                <p className="text-lg text-muted-foreground">
                  The seller hasn't uploaded documents yet. Send them a message
                  below to ask for what you need.
                </p>
              ) : (
                <ul className="divide-y">
                  {listing.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
                        <div>
                          <p className="text-base font-semibold">
                            {doc.name ?? DOC_TYPE_LABELS[doc.type]}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {DOC_TYPE_LABELS[doc.type]} · uploaded {formatDate(doc.uploadedAt)}
                          </p>
                        </div>
                        {doc.verified && (
                          <Badge variant="success">
                            <BadgeCheck aria-hidden="true" /> Reviewed
                          </Badge>
                        )}
                      </div>
                      <Button asChild variant="outline" size="sm">
                        {/* Link opens a short-lived signed URL after an access check. */}
                        <a
                          href={`/api/documents/${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Download aria-hidden="true" /> View
                        </a>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {!isOwner && (
            <Card>
              <CardHeader>
                <CardTitle>Send the seller a message</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  action={sendDataRoomMessage.bind(null, listing.id)}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      name="subject"
                      required
                      placeholder="e.g. Question about the lease"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="message">Your message</Label>
                    <Textarea
                      id="message"
                      name="message"
                      required
                      placeholder="Introduce yourself and ask your questions. The seller receives this by email and can reply to you directly."
                    />
                  </div>
                  <Button type="submit" size="lg">
                    Send message
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {!isOwner && (
            <Card className="border-primary/40">
              <CardHeader>
                <CardTitle>Ready to make an offer?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-base text-muted-foreground">
                  A Letter of Intent (LOI) puts your price and terms in
                  writing. It's mostly non-binding - it starts the real
                  conversation.
                </p>
                {loi && loi.status !== "DECLINED" ? (
                  <Button asChild size="lg" className="w-full">
                    <Link href={`/loi/${loi.id}`}>View my offer ({loi.status.toLowerCase()})</Link>
                  </Button>
                ) : (
                  <Button asChild size="lg" variant="accent" className="w-full">
                    <Link href={`/listings/${listing.slug}/loi/new`}>
                      Write a Letter of Intent
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {nda?.signedPdfUrl && (
            <Card>
              <CardContent className="p-6">
                <p className="text-base font-semibold">Your signed NDA</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Signed {formatDate(nda.signedAt)} by {nda.signerName}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <a href={`/api/ndas/${nda.id}/pdf`} target="_blank" rel="noopener noreferrer">
                    <Download aria-hidden="true" /> Download PDF
                  </a>
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-6 text-sm leading-relaxed text-muted-foreground">
              Everything in this data room is confidential under your NDA.
              Don't share it with anyone except your attorney, accountant, or
              lender.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
