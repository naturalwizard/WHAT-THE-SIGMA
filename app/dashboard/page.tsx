import {
  BellRing,
  FileSignature,
  FolderOpen,
  Handshake,
  PlusCircle,
  Store,
  Trash2,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { createListingDraftAction } from "@/actions/listing";
import { becomeSeller, saveBuyerProfile, saveSellerProfile } from "@/actions/profile";
import { deleteSavedSearch } from "@/actions/search";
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

export const metadata: Metadata = { title: "My dashboard" };
export const dynamic = "force-dynamic";

const LISTING_STATUS_BADGES: Record<string, { label: string; variant: "muted" | "secondary" | "success" | "warning" }> = {
  DRAFT: { label: "Draft", variant: "muted" },
  PENDING: { label: "In review", variant: "warning" },
  ACTIVE: { label: "Live", variant: "success" },
  UNDER_CONTRACT: { label: "Under contract", variant: "warning" },
  SOLD: { label: "Sold", variant: "secondary" },
  HIDDEN: { label: "Hidden", variant: "muted" },
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { error?: string; saved?: string };
}) {
  const user = await requireUser();

  const [listings, ndas, loisAsBuyer, loisAsSeller, deals, savedSearches, sellerProfile, buyerProfile] =
    await Promise.all([
      prisma.listing.findMany({
        where: { sellerId: user.id },
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { ndas: true, lois: true } } },
      }),
      prisma.nDA.findMany({
        where: { buyerId: user.id },
        include: { listing: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.lOI.findMany({
        where: { buyerId: user.id },
        include: { listing: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.lOI.findMany({
        where: { sellerId: user.id, status: { not: "DRAFT" } },
        include: { listing: true, buyer: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.dealRoom.findMany({
        where: { OR: [{ buyerId: user.id }, { sellerId: user.id }] },
        include: { listing: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.savedSearch.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.sellerProfile.findUnique({ where: { userId: user.id } }),
      prisma.buyerProfile.findUnique({ where: { userId: user.id } }),
    ]);

  const isSeller = user.role === "SELLER" || user.role === "ADMIN";
  const draftListing = listings.find((l) => l.status === "DRAFT");
  const sellerActionLois = loisAsSeller.filter((l) => l.status === "SENT");

  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Hello{user.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-lg text-muted-foreground">
            Everything about your {isSeller ? "sale" : "search"} in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isSeller ? (
            <form action={createListingDraftAction}>
              <Button type="submit">
                <PlusCircle aria-hidden="true" /> New listing
              </Button>
            </form>
          ) : (
            <Button asChild>
              <Link href="/listings">Browse businesses</Link>
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Flash
          error={searchParams.error}
          success={searchParams.saved === "profile" ? "Profile saved." : undefined}
        />
      </div>

      {draftListing && (
        <Card className="mt-6 border-accent/60 bg-accent/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <p className="text-lg font-semibold">
                Finish setting up "{draftListing.title}"
              </p>
              <p className="text-base text-muted-foreground">
                You're on step {Math.min(draftListing.draftStep, 6)} of 6 - about{" "}
                {Math.max(1, 6 - draftListing.draftStep) * 3} more minutes.
              </p>
            </div>
            <Button asChild variant="accent" size="lg">
              <Link href={`/sell/listings/${draftListing.id}/edit?step=${Math.min(draftListing.draftStep, 6)}`}>
                Pick up where I left off
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {sellerActionLois.length > 0 && (
        <Card className="mt-6 border-primary/50 bg-primary/5">
          <CardContent className="p-6">
            <p className="text-lg font-semibold">
              You have {sellerActionLois.length}{" "}
              {sellerActionLois.length === 1 ? "offer" : "offers"} waiting for a
              response
            </p>
            <ul className="mt-3 space-y-2">
              {sellerActionLois.map((loi) => (
                <li key={loi.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base">
                    {usd(loi.price)} for "{loi.listing.title}" from{" "}
                    {loi.buyer.name ?? "a buyer"}
                  </span>
                  <Button asChild size="sm" variant="accent">
                    <Link href={`/loi/${loi.id}`}>Respond</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Seller column */}
        {isSeller && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-6 w-6 text-primary" aria-hidden="true" />
                My listings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {listings.length === 0 ? (
                <p className="text-base text-muted-foreground">
                  No listings yet - press "New listing" above to begin.
                </p>
              ) : (
                <ul className="divide-y">
                  {listings.map((listing) => {
                    const badge = LISTING_STATUS_BADGES[listing.status];
                    return (
                      <li key={listing.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div>
                          <Link
                            href={`/sell/listings/${listing.id}`}
                            className="text-base font-semibold text-primary hover:underline"
                          >
                            {listing.title}
                          </Link>
                          <p className="text-sm text-muted-foreground">
                            {usd(listing.askingPrice)} · {listing._count.ndas} access
                            requests · {listing._count.lois} offers
                          </p>
                        </div>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {/* Buyer: NDAs / data rooms */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-6 w-6 text-primary" aria-hidden="true" />
              Businesses I'm looking into
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ndas.length === 0 ? (
              <p className="text-base text-muted-foreground">
                When you request access to a listing, it shows up here.{" "}
                <Link href="/listings" className="font-semibold text-primary underline">
                  Start browsing
                </Link>
              </p>
            ) : (
              <ul className="divide-y">
                {ndas.map((nda) => (
                  <li key={nda.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-base font-semibold">{nda.listing.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {nda.status === "SIGNED"
                          ? "NDA signed - data room open"
                          : nda.status === "DECLINED"
                            ? "Request declined"
                            : "NDA not signed yet"}
                      </p>
                    </div>
                    {nda.status === "SIGNED" ? (
                      <Button asChild size="sm">
                        <Link href={`/data-room/${nda.listingId}`}>Data room</Link>
                      </Button>
                    ) : nda.status === "REQUESTED" ? (
                      <Button asChild size="sm" variant="accent">
                        <Link href={`/ndas/${nda.id}/sign`}>Sign NDA</Link>
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Offers I made */}
        {loisAsBuyer.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSignature className="h-6 w-6 text-primary" aria-hidden="true" />
                My offers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {loisAsBuyer.map((loi) => (
                  <li key={loi.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-base font-semibold">
                        {usd(loi.price)} · {loi.listing.title}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {loi.status === "DRAFT" && "Draft - not sent"}
                        {loi.status === "SENT" && "Waiting on the seller"}
                        {loi.status === "COUNTER" && "Seller suggested changes"}
                        {loi.status === "SIGNED" && "Signed by both parties"}
                        {loi.status === "DECLINED" && "Declined"}
                      </p>
                    </div>
                    <Button
                      asChild
                      size="sm"
                      variant={loi.status === "COUNTER" || loi.status === "DRAFT" ? "accent" : "outline"}
                    >
                      <Link href={`/loi/${loi.id}`}>
                        {loi.status === "COUNTER" ? "Review changes" : "View"}
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Deals */}
        {deals.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Handshake className="h-6 w-6 text-primary" aria-hidden="true" />
                My deals in progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {deals.map((deal) => (
                  <li key={deal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-base font-semibold">{deal.listing.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Stage: {deal.status.replace(/_/g, " ").toLowerCase()} · updated{" "}
                        {formatDate(deal.updatedAt)}
                      </p>
                    </div>
                    <Button asChild size="sm">
                      <Link href={`/deals/${deal.id}`}>Open deal room</Link>
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Saved searches */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BellRing className="h-6 w-6 text-primary" aria-hidden="true" />
              Saved searches & alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {savedSearches.length === 0 ? (
              <p className="text-base text-muted-foreground">
                Save a search on the{" "}
                <Link href="/listings" className="font-semibold text-primary underline">
                  browse page
                </Link>{" "}
                and we'll email you when new matches are listed.
              </p>
            ) : (
              <ul className="divide-y">
                {savedSearches.map((search) => {
                  const params = new URLSearchParams(
                    search.params as Record<string, string>,
                  ).toString();
                  return (
                    <li key={search.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <Link
                        href={`/listings?${params}`}
                        className="text-base font-semibold text-primary hover:underline"
                      >
                        {search.name}
                      </Link>
                      <form action={deleteSavedSearch.bind(null, search.id)}>
                        <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                          <Trash2 aria-hidden="true" /> Remove
                        </Button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Profile */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {isSeller ? (
          <details className="rounded-lg border bg-card">
            <summary className="cursor-pointer p-5 text-lg font-semibold text-primary">
              My seller profile
            </summary>
            <div className="border-t p-5">
              <form action={saveSellerProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="seller-bio">A little about you</Label>
                  <Textarea
                    id="seller-bio"
                    name="bio"
                    defaultValue={sellerProfile?.bio ?? ""}
                    placeholder="Buyers like knowing who they're dealing with. A sentence or two is plenty."
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="yearsInBusiness">Years in business</Label>
                    <Input
                      id="yearsInBusiness"
                      name="yearsInBusiness"
                      inputMode="numeric"
                      defaultValue={sellerProfile?.yearsInBusiness ?? ""}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="seller-location">Where you're based</Label>
                    <Input
                      id="seller-location"
                      name="location"
                      defaultValue={sellerProfile?.location ?? ""}
                      placeholder="e.g. Dayton, OH"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="industries">Your industries (separate with commas)</Label>
                  <Input
                    id="industries"
                    name="industries"
                    defaultValue={sellerProfile?.industries.join(", ") ?? ""}
                    placeholder="e.g. HVAC, plumbing"
                  />
                </div>
                <Button type="submit" variant="secondary">
                  Save profile
                </Button>
              </form>
            </div>
          </details>
        ) : (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
              <p className="text-base">
                Also thinking of selling a business? You can do both from one
                account.
              </p>
              <form action={becomeSeller}>
                <Button type="submit" variant="outline">
                  Add selling to my account
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <details className="rounded-lg border bg-card">
          <summary className="cursor-pointer p-5 text-lg font-semibold text-primary">
            My buyer profile
          </summary>
          <div className="border-t p-5">
            <form action={saveBuyerProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="buyer-bio">A little about you</Label>
                <Textarea
                  id="buyer-bio"
                  name="bio"
                  defaultValue={buyerProfile?.bio ?? ""}
                  placeholder="Sellers care who takes over. Say a word about your background and why you're buying."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="locations">Areas you're looking in</Label>
                  <Input
                    id="locations"
                    name="locations"
                    defaultValue={buyerProfile?.locations.join(", ") ?? ""}
                    placeholder="e.g. Columbus OH, Dayton OH"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="interests">Types of businesses</Label>
                  <Input
                    id="interests"
                    name="interests"
                    defaultValue={buyerProfile?.interests.join(", ") ?? ""}
                    placeholder="e.g. Laundromat, HVAC"
                  />
                </div>
              </div>
              <Button type="submit" variant="secondary">
                Save profile
              </Button>
            </form>
          </div>
        </details>
      </div>
    </div>
  );
}
