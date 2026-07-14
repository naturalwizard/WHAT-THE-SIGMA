import { BadgeCheck, ExternalLink, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addAdminNote,
  approveListing,
  setDocumentVerified,
  setListingHidden,
  setListingVerified,
} from "@/actions/admin";
import { Flash } from "@/components/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Admin - review listing" };
export const dynamic = "force-dynamic";

export default async function AdminListingDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requireUser("ADMIN");
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    include: {
      seller: { include: { sellerProfile: true } },
      documents: { orderBy: { uploadedAt: "desc" } },
      adminNotes: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true, email: true } } },
      },
    },
  });
  if (!listing) notFound();

  return (
    <div className="container py-8">
      <Flash error={searchParams.error} />

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-base text-muted-foreground">
            <Link href="/admin/listings" className="text-primary underline">
              ← All listings
            </Link>
          </p>
          <h1 className="mt-2 text-3xl font-bold">{listing.title}</h1>
          <p className="mt-1 text-lg text-muted-foreground">
            {listing.seller.name ?? "Unnamed seller"} ({listing.seller.email}) ·{" "}
            {usd(listing.askingPrice)} · status:{" "}
            <Badge
              variant={
                listing.status === "ACTIVE"
                  ? "success"
                  : listing.status === "PENDING"
                    ? "warning"
                    : "muted"
              }
            >
              {listing.status.replace(/_/g, " ").toLowerCase()}
            </Badge>
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/listings/${listing.slug}`}>
            <ExternalLink aria-hidden="true" /> View public page
          </Link>
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {listing.status === "PENDING" && (
          <form action={approveListing.bind(null, listing.id)}>
            <Button type="submit">Approve & publish</Button>
          </form>
        )}
        {listing.status !== "HIDDEN" ? (
          <form action={setListingHidden.bind(null, listing.id, true)}>
            <Button type="submit" variant="destructive">
              Hide from buyers
            </Button>
          </form>
        ) : (
          <form action={setListingHidden.bind(null, listing.id, false)}>
            <Button type="submit" variant="outline">
              Restore listing
            </Button>
          </form>
        )}
        {listing.verified ? (
          <form action={setListingVerified.bind(null, listing.id, false)}>
            <Button type="submit" variant="ghost">
              Remove Verified badge
            </Button>
          </form>
        ) : (
          <form action={setListingVerified.bind(null, listing.id, true)}>
            <Button type="submit" variant="secondary">
              <BadgeCheck aria-hidden="true" /> Grant Verified badge
            </Button>
          </form>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Documents ({listing.documents.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {listing.documents.length === 0 ? (
              <p className="text-base text-muted-foreground">No documents uploaded.</p>
            ) : (
              <ul className="divide-y">
                {listing.documents.map((doc) => (
                  <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
                      <div>
                        <a
                          href={`/api/documents/${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-base font-semibold text-primary underline"
                        >
                          {doc.name ?? doc.type}
                        </a>
                        <p className="text-sm text-muted-foreground">
                          {doc.type} · {formatDate(doc.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <form
                      action={setDocumentVerified.bind(
                        null,
                        listing.id,
                        doc.id,
                        !doc.verified,
                      )}
                    >
                      <Button
                        type="submit"
                        size="sm"
                        variant={doc.verified ? "ghost" : "secondary"}
                      >
                        {doc.verified ? "Unverify" : "Mark verified"}
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Moderation notes</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={addAdminNote} className="space-y-3">
              <input type="hidden" name="listingId" value={listing.id} />
              <Textarea
                name="content"
                required
                placeholder="Add a note about this listing…"
                className="min-h-[80px]"
              />
              <div className="flex items-center gap-3">
                <Select name="severity" defaultValue="INFO" className="w-44">
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="BLOCK">Block (hides listing)</option>
                </Select>
                <Button type="submit" variant="secondary">
                  Add note
                </Button>
              </div>
            </form>

            {listing.adminNotes.length > 0 && (
              <ul className="mt-5 space-y-3">
                {listing.adminNotes.map((note) => (
                  <li key={note.id} className="rounded-md border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={
                          note.severity === "BLOCK"
                            ? "destructive"
                            : note.severity === "WARNING"
                              ? "warning"
                              : "muted"
                        }
                      >
                        {note.severity.toLowerCase()}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {note.author?.name ?? note.author?.email ?? "system"} ·{" "}
                        {formatDate(note.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-base">{note.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
