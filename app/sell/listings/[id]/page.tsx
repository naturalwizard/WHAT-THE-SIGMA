import {
  BadgeCheck,
  Eye,
  FileSignature,
  FileText,
  Handshake,
  PencilLine,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setListingVisibility } from "@/actions/listing";
import { startVerifiedUpgrade } from "@/actions/billing";
import { declineNdaAction } from "@/actions/nda";
import { Flash } from "@/components/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Manage listing" };
export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, { label: string; variant: "muted" | "secondary" | "success" | "warning" }> = {
  DRAFT: { label: "Draft - not published", variant: "muted" },
  PENDING: { label: "Waiting for review", variant: "warning" },
  ACTIVE: { label: "Live - visible to buyers", variant: "success" },
  UNDER_CONTRACT: { label: "Under contract", variant: "warning" },
  SOLD: { label: "Sold", variant: "secondary" },
  HIDDEN: { label: "Hidden from buyers", variant: "muted" },
};

export default async function ManageListingPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string; published?: string; upgraded?: string };
}) {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    include: {
      documents: true,
      ndas: { include: { buyer: true }, orderBy: { createdAt: "desc" } },
      lois: { include: { buyer: true }, orderBy: { updatedAt: "desc" } },
      dealRooms: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!listing || (listing.sellerId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  const status = STATUS_LABELS[listing.status] ?? STATUS_LABELS.DRAFT;
  const success =
    searchParams.published === "1"
      ? listing.status === "PENDING"
        ? "Submitted! Our team will review your listing, usually within one business day."
        : "Your listing is live. We'll email you when buyers request access."
      : searchParams.upgraded === "1" || searchParams.upgraded === "mock"
        ? "Upgrade complete - your listing now has the Verified tier and priority placement."
        : undefined;

  return (
    <div className="container py-8">
      <Flash error={searchParams.error} success={success} />

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={status.variant} className="px-3 py-1 text-base">
              {status.label}
            </Badge>
            {listing.tier === "VERIFIED" && (
              <Badge variant="success">
                <BadgeCheck aria-hidden="true" /> Verified tier
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-bold">{listing.title}</h1>
          <p className="mt-1 text-lg text-muted-foreground">
            Asking {usd(listing.askingPrice)} · created {formatDate(listing.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/sell/listings/${listing.id}/edit?step=${Math.min(listing.draftStep, 6)}`}>
              <PencilLine aria-hidden="true" />
              {listing.status === "DRAFT" ? "Continue setup" : "Edit listing"}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/listings/${listing.slug}`}>
              <Eye aria-hidden="true" /> View as a buyer
            </Link>
          </Button>
          {listing.status === "ACTIVE" && (
            <form action={setListingVisibility.bind(null, listing.id, true)}>
              <Button type="submit" variant="ghost">
                Hide listing
              </Button>
            </form>
          )}
          {listing.status === "HIDDEN" && (
            <form action={setListingVisibility.bind(null, listing.id, false)}>
              <Button type="submit" variant="ghost">
                Put listing back up
              </Button>
            </form>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <Eye className="h-8 w-8 text-primary" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold">{listing.viewsCount}</p>
              <p className="text-base text-muted-foreground">listing views</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <Users className="h-8 w-8 text-primary" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold">{listing.ndaCount}</p>
              <p className="text-base text-muted-foreground">access requests</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <FileText className="h-8 w-8 text-primary" aria-hidden="true" />
            <div>
              <p className="text-2xl font-bold">{listing.documents.length}</p>
              <p className="text-base text-muted-foreground">documents uploaded</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {listing.tier === "FREE" && (
        <Card className="mt-6 border-accent/50 bg-accent/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="max-w-xl">
              <p className="text-lg font-semibold">
                Stand out with the Verified upgrade
              </p>
              <p className="mt-1 text-base text-muted-foreground">
                Our team reviews your documents, your listing earns the
                Verified badge, and it appears above free listings in search.
                One-time payment.
              </p>
            </div>
            <form action={startVerifiedUpgrade.bind(null, listing.id)}>
              <Button type="submit" variant="accent" size="lg">
                Upgrade to Verified
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" aria-hidden="true" />
              Buyer access requests (NDAs)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {listing.ndas.length === 0 ? (
              <p className="text-base text-muted-foreground">
                No requests yet. Buyers who want your private details will show
                up here.
              </p>
            ) : (
              <ul className="divide-y">
                {listing.ndas.map((nda) => (
                  <li key={nda.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-base font-semibold">
                        {nda.buyer.name ?? nda.buyer.email}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {nda.status === "SIGNED"
                          ? `Signed the NDA ${formatDate(nda.signedAt)} - can view your documents`
                          : nda.status === "DECLINED"
                            ? "You declined this request"
                            : `Requested access ${formatDate(nda.createdAt)} - hasn't signed yet`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {nda.status === "SIGNED" && nda.signedPdfUrl && (
                        <Button asChild variant="outline" size="sm">
                          <a href={`/api/ndas/${nda.id}/pdf`} target="_blank" rel="noopener noreferrer">
                            Signed NDA
                          </a>
                        </Button>
                      )}
                      {nda.status === "REQUESTED" && (
                        <form action={declineNdaAction.bind(null, nda.id)}>
                          <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                            Decline
                          </Button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSignature className="h-6 w-6 text-primary" aria-hidden="true" />
              Offers (Letters of Intent)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {listing.lois.filter((l) => l.status !== "DRAFT").length === 0 ? (
              <p className="text-base text-muted-foreground">
                No offers yet. Buyers usually make offers after reviewing your
                data room.
              </p>
            ) : (
              <ul className="divide-y">
                {listing.lois
                  .filter((l) => l.status !== "DRAFT")
                  .map((loi) => (
                    <li key={loi.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-base font-semibold">
                          {usd(loi.price)} from {loi.buyer.name ?? loi.buyer.email}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {loi.status === "SENT" && "Waiting for your response"}
                          {loi.status === "COUNTER" && "You sent a counter-offer"}
                          {loi.status === "SIGNED" && "Signed by both parties"}
                          {loi.status === "DECLINED" && "Declined"}
                        </p>
                      </div>
                      <Button asChild size="sm" variant={loi.status === "SENT" ? "accent" : "outline"}>
                        <Link href={`/loi/${loi.id}`}>
                          {loi.status === "SENT" ? "Respond" : "View"}
                        </Link>
                      </Button>
                    </li>
                  ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {listing.dealRooms.length > 0 && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Handshake className="h-6 w-6 text-primary" aria-hidden="true" />
              Deal rooms
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {listing.dealRooms.map((deal) => (
                <li key={deal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <p className="text-base">
                    Opened {formatDate(deal.createdAt)} · stage:{" "}
                    <strong>{deal.status.replace(/_/g, " ").toLowerCase()}</strong>
                  </p>
                  <Button asChild size="sm">
                    <Link href={`/deals/${deal.id}`}>Open deal room</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
