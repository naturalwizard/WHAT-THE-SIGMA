import {
  BadgeCheck,
  Calculator,
  FileLock2,
  MapPin,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requestNdaAction } from "@/actions/nda";
import { Flash } from "@/components/flash";
import { HelpTip } from "@/components/help-tip";
import { TrustBadges } from "@/components/trust-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { monthlyPayment } from "@/lib/finance";
import { daysSince, usd, usdExact } from "@/lib/format";
import { redactPII } from "@/lib/redact";
import { checklistIsComplete } from "@/lib/trust";

export const dynamic = "force-dynamic";

async function getListing(slug: string) {
  return prisma.listing.findUnique({
    where: { slug },
    include: {
      seller: { include: { sellerProfile: true } },
      documents: { select: { id: true, verified: true } },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const listing = await getListing(params.slug);
  return { title: listing ? listing.title : "Listing" };
}

export default async function ListingDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { error?: string; requested?: string };
}) {
  const listing = await getListing(params.slug);
  if (!listing) notFound();

  const user = await getCurrentUser();
  const isOwner = user?.id === listing.sellerId;
  const isAdmin = user?.role === "ADMIN";

  const publiclyVisible = ["ACTIVE", "UNDER_CONTRACT", "SOLD"].includes(
    listing.status,
  );
  if (!publiclyVisible && !isOwner && !isAdmin) notFound();

  // Count views from people who aren't the owner (best-effort).
  if (!isOwner && !isAdmin) {
    await prisma.listing.update({
      where: { id: listing.id },
      data: { viewsCount: { increment: 1 } },
    });
  }

  const nda = user
    ? await prisma.nDA.findUnique({
        where: {
          listingId_buyerId: { listingId: listing.id, buyerId: user.id },
        },
      })
    : null;

  const days = daysSince(listing.publishedAt);
  const multiple =
    listing.askingPrice && listing.cashFlowLTM
      ? (listing.askingPrice / listing.cashFlowLTM).toFixed(1)
      : null;

  const financedAmount =
    listing.askingPrice != null && listing.downPaymentDesired != null
      ? listing.askingPrice - listing.downPaymentDesired
      : null;
  const estMonthly =
    listing.sellerFinancing &&
    financedAmount != null &&
    financedAmount > 0 &&
    listing.financingTermMonths &&
    listing.financingRate != null
      ? monthlyPayment(financedAmount, listing.financingRate, listing.financingTermMonths)
      : null;

  return (
    <div className="container py-8">
      <Flash
        error={searchParams.error}
        success={
          searchParams.requested === "1"
            ? "Request sent - the seller has been notified."
            : undefined
        }
      />

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {listing.verified && (
              <Badge variant="success">
                <BadgeCheck aria-hidden="true" /> Verified listing
              </Badge>
            )}
            {listing.sellerFinancing && (
              <Badge variant="secondary">Seller financing available</Badge>
            )}
            {listing.status === "UNDER_CONTRACT" && (
              <Badge variant="warning">Under contract</Badge>
            )}
            {listing.status === "SOLD" && <Badge variant="muted">Sold</Badge>}
            {!publiclyVisible && (
              <Badge variant="muted">Preview - not public ({listing.status.toLowerCase()})</Badge>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">{listing.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="h-5 w-5" aria-hidden="true" />
              {[listing.city, listing.state].filter(Boolean).join(", ") || "United States"}
            </span>
            {listing.category && <span>{listing.category}</span>}
            {days != null && <span>{days === 0 ? "Listed today" : `${days} days on the market`}</span>}
            <span className="flex items-center gap-1">
              <Users className="h-5 w-5" aria-hidden="true" />
              {listing.ndaCount} buyer{listing.ndaCount === 1 ? "" : "s"} requested access
            </span>
          </p>
        </div>
        {isOwner && (
          <Button asChild variant="outline">
            <Link href={`/sell/listings/${listing.id}`}>Manage my listing</Link>
          </Button>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Key numbers */}
          <Card>
            <CardContent className="grid gap-6 p-6 sm:grid-cols-3">
              <div>
                <p className="text-base font-medium text-muted-foreground">Asking price</p>
                <p className="text-2xl font-bold">{usd(listing.askingPrice)}</p>
              </div>
              <div>
                <p className="text-base font-medium text-muted-foreground">
                  Yearly revenue
                </p>
                <p className="text-2xl font-bold">{usd(listing.revenueLTM)}</p>
              </div>
              <div>
                <p className="text-base font-medium text-muted-foreground">
                  Yearly cash flow
                </p>
                <p className="text-2xl font-bold">{usd(listing.cashFlowLTM)}</p>
                <HelpTip>
                  Cash flow (sometimes called SDE - seller's discretionary
                  earnings) is roughly what the business pays its owner each
                  year: profit plus the owner's salary and perks, before taxes
                  and interest.
                </HelpTip>
              </div>
              {multiple && (
                <div className="sm:col-span-3">
                  <p className="text-base text-muted-foreground">
                    Asking price is about{" "}
                    <strong className="text-foreground">{multiple}×</strong> yearly
                    cash flow
                    {listing.growthTrend && (
                      <>
                        {" "}
                        · business is <strong className="text-foreground">{listing.growthTrend.toLowerCase()}</strong>
                      </>
                    )}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* About */}
          <section>
            <h2 className="text-2xl font-semibold">About this business</h2>
            <p className="mt-3 whitespace-pre-line text-lg leading-relaxed">
              {redactPII(listing.description) ||
                "The seller hasn't added a public description yet. Request access to learn more."}
            </p>
            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              {listing.yearFounded && (
                <div className="rounded-lg bg-muted p-4">
                  <dt className="text-sm font-medium text-muted-foreground">Founded</dt>
                  <dd className="text-lg font-semibold">{listing.yearFounded}</dd>
                </div>
              )}
              {listing.employees != null && (
                <div className="rounded-lg bg-muted p-4">
                  <dt className="text-sm font-medium text-muted-foreground">Employees</dt>
                  <dd className="text-lg font-semibold">{listing.employees}</dd>
                </div>
              )}
              {listing.hours && (
                <div className="rounded-lg bg-muted p-4">
                  <dt className="text-sm font-medium text-muted-foreground">Hours</dt>
                  <dd className="text-lg font-semibold">{listing.hours}</dd>
                </div>
              )}
            </dl>
            {listing.reasonForSelling && (
              <div className="mt-4 rounded-lg border-l-4 border-primary bg-primary/5 p-4">
                <p className="text-base font-semibold">Why the owner is selling</p>
                <p className="mt-1 text-base">{redactPII(listing.reasonForSelling)}</p>
              </div>
            )}
          </section>

          {/* Seller financing */}
          {listing.sellerFinancing && (
            <Card className="border-primary/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-6 w-6 text-primary" aria-hidden="true" />
                  Seller financing terms
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-base text-muted-foreground">Down payment the seller would like</dt>
                    <dd className="text-xl font-bold">{usd(listing.downPaymentDesired)}</dd>
                  </div>
                  {financedAmount != null && financedAmount > 0 && (
                    <div>
                      <dt className="text-base text-muted-foreground">Amount the seller would finance</dt>
                      <dd className="text-xl font-bold">{usd(financedAmount)}</dd>
                    </div>
                  )}
                  {listing.financingTermMonths && (
                    <div>
                      <dt className="text-base text-muted-foreground">Proposed term</dt>
                      <dd className="text-xl font-bold">{listing.financingTermMonths} months</dd>
                    </div>
                  )}
                  {listing.financingRate != null && (
                    <div>
                      <dt className="text-base text-muted-foreground">Proposed interest rate</dt>
                      <dd className="text-xl font-bold">{listing.financingRate}% per year</dd>
                    </div>
                  )}
                </dl>
                {estMonthly != null && (
                  <p className="mt-4 rounded-lg bg-primary/10 p-4 text-lg">
                    Estimated monthly payment:{" "}
                    <strong>{usdExact(estMonthly)}</strong>
                  </p>
                )}
                <Button asChild variant="link" className="mt-2 px-0">
                  <Link
                    href={`/tools/financing-calculator?price=${listing.askingPrice ?? ""}&down=${listing.downPaymentDesired ?? ""}&rate=${listing.financingRate ?? ""}&term=${listing.financingTermMonths ?? ""}`}
                  >
                    Try your own numbers in the calculator →
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileLock2 className="h-6 w-6 text-primary" aria-hidden="true" />
                Private details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-base text-muted-foreground">
                Financial documents, the exact address, and the seller's
                contact details unlock after you sign a confidentiality
                agreement (NDA). It takes about 2 minutes.
              </p>
              {!user && (
                <Button asChild size="lg" className="w-full">
                  <Link href={`/signin?callbackUrl=/listings/${listing.slug}`}>
                    Sign in to request access
                  </Link>
                </Button>
              )}
              {user && isOwner && (
                <p className="rounded-md bg-muted p-3 text-base">
                  This is your listing - buyers will see a "Request access"
                  button here.
                </p>
              )}
              {user && !isOwner && !nda && listing.status !== "SOLD" && (
                <form action={requestNdaAction.bind(null, listing.id)}>
                  <Button type="submit" size="lg" className="w-full">
                    Request access (sign NDA)
                  </Button>
                </form>
              )}
              {user && nda?.status === "REQUESTED" && (
                <Button asChild size="lg" className="w-full">
                  <Link href={`/ndas/${nda.id}/sign`}>Finish signing the NDA</Link>
                </Button>
              )}
              {user && nda?.status === "SIGNED" && (
                <Button asChild size="lg" variant="accent" className="w-full">
                  <Link href={`/data-room/${listing.id}`}>Open the data room</Link>
                </Button>
              )}
              {user && nda?.status === "DECLINED" && (
                <p className="rounded-md bg-muted p-3 text-base">
                  The seller declined this request.
                </p>
              )}
              {listing.status === "SOLD" && (
                <p className="rounded-md bg-muted p-3 text-base">
                  This business has been sold. Browse other listings to find a
                  similar opportunity.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <TrustBadges
                input={{
                  documentsCount: listing.documents.length,
                  anyDocumentVerified: listing.documents.some((d) => d.verified),
                  checklistComplete: checklistIsComplete(listing.verificationChecklist),
                  listingVerified: listing.verified,
                  sellerVerified: listing.seller.sellerProfile?.verified ?? false,
                  financingTermsComplete:
                    listing.sellerFinancing &&
                    listing.financingTermMonths != null &&
                    listing.financingRate != null,
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-base text-muted-foreground">
              <p className="font-semibold text-foreground">A note on privacy</p>
              <p className="mt-2">
                To protect the seller, the exact address and anything that
                could identify the business is hidden until an NDA is signed.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
