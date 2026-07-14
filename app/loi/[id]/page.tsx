import { Download, FileSignature, Handshake } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  counterLoiAction,
  declineLoiAction,
  sendLoiAction,
  signLoiAction,
} from "@/actions/loi";
import { Flash } from "@/components/flash";
import { LoiFormFields } from "@/components/loi-form-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { monthlyPayment } from "@/lib/finance";
import { formatDate, usd, usdExact } from "@/lib/format";

export const metadata: Metadata = { title: "Letter of Intent" };
export const dynamic = "force-dynamic";

const STATUS_INFO: Record<
  string,
  { label: string; variant: "default" | "secondary" | "success" | "warning" | "destructive" | "muted" }
> = {
  DRAFT: { label: "Draft - not sent yet", variant: "muted" },
  SENT: { label: "Sent to the seller", variant: "secondary" },
  COUNTER: { label: "Seller suggested changes", variant: "warning" },
  SIGNED: { label: "Signed by both parties", variant: "success" },
  DECLINED: { label: "Declined", variant: "destructive" },
};

export default async function LoiPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: {
    error?: string;
    created?: string;
    sent?: string;
    signed?: string;
    updated?: string;
  };
}) {
  const user = await requireUser();
  const loi = await prisma.lOI.findUnique({
    where: { id: params.id },
    include: { listing: true, buyer: true, seller: true, dealRoom: true },
  });
  if (!loi) notFound();

  const isBuyer = loi.buyerId === user.id;
  const isSeller = loi.sellerId === user.id;
  if (!isBuyer && !isSeller && user.role !== "ADMIN") notFound();

  const status = STATUS_INFO[loi.status] ?? STATUS_INFO.DRAFT;
  const financed = loi.price - loi.downPayment;
  const estMonthly =
    financed > 0 && loi.financingTermMonths && loi.financingRate != null
      ? monthlyPayment(financed, loi.financingRate, loi.financingTermMonths)
      : null;

  const iSigned = isBuyer ? Boolean(loi.buyerSignedAt) : Boolean(loi.sellerSignedAt);
  const canSign =
    !iSigned &&
    loi.status !== "DECLINED" &&
    loi.status !== "SIGNED" &&
    !(loi.status === "DRAFT" && isSeller) &&
    (isBuyer || isSeller);
  const canCounter =
    loi.status !== "DECLINED" && loi.status !== "SIGNED" && (isBuyer || isSeller);

  const success = searchParams.created
    ? "Offer saved. Review it below, then send it to the seller."
    : searchParams.sent
      ? "Your offer is on its way - the seller has been notified by email."
      : searchParams.signed
        ? "Signed. We'll let you know when the other party signs."
        : searchParams.updated
          ? "The new terms were sent to the other party."
          : undefined;

  return (
    <div className="container max-w-3xl py-10">
      <Flash error={searchParams.error} success={success} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileSignature className="h-10 w-10 text-primary" aria-hidden="true" />
          <div>
            <h1 className="text-3xl font-bold">Letter of Intent</h1>
            <p className="text-lg text-muted-foreground">
              for{" "}
              <Link
                href={`/listings/${loi.listing.slug}`}
                className="text-primary underline"
              >
                {loi.listing.title}
              </Link>
            </p>
          </div>
        </div>
        <Badge variant={status.variant} className="px-3 py-1 text-base">
          {status.label}
        </Badge>
      </div>

      {/* Terms summary */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Proposed terms</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-base text-muted-foreground">Offer price</dt>
              <dd className="text-2xl font-bold">{usd(loi.price)}</dd>
            </div>
            <div>
              <dt className="text-base text-muted-foreground">Down payment</dt>
              <dd className="text-2xl font-bold">{usd(loi.downPayment)}</dd>
            </div>
            <div>
              <dt className="text-base text-muted-foreground">Structure</dt>
              <dd className="text-lg font-semibold">
                {loi.structure === "ASSET"
                  ? "Asset purchase"
                  : loi.structure === "STOCK"
                    ? "Stock/equity purchase"
                    : "Mixed / to be finalized"}
              </dd>
            </div>
            <div>
              <dt className="text-base text-muted-foreground">Seller financing</dt>
              <dd className="text-lg font-semibold">
                {financed > 0 && loi.financingTermMonths && loi.financingRate != null
                  ? `${usd(financed)} over ${loi.financingTermMonths} months at ${loi.financingRate}%`
                  : "None - full payment at closing"}
              </dd>
              {estMonthly != null && (
                <p className="text-base text-muted-foreground">
                  ≈ {usdExact(estMonthly)}/month
                </p>
              )}
            </div>
          </dl>

          <div className="mt-6">
            <p className="text-base font-semibold">Conditions before closing</p>
            {loi.contingencies.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-6 text-base">
                {loi.contingencies.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : (
              <p className="text-base text-muted-foreground">None listed.</p>
            )}
          </div>

          {loi.timelineNotes && (
            <div className="mt-4">
              <p className="text-base font-semibold">Timeline & notes</p>
              <p className="mt-1 whitespace-pre-line text-base">{loi.timelineNotes}</p>
            </div>
          )}

          <div className="mt-6 grid gap-3 border-t pt-4 sm:grid-cols-2">
            <p className="text-base">
              <span className="font-semibold">Buyer:</span> {loi.buyer.name ?? loi.buyer.email}
              {loi.buyerSignedAt ? (
                <span className="block text-sm text-success">
                  Signed {formatDate(loi.buyerSignedAt)} as "{loi.buyerSignName}"
                </span>
              ) : (
                <span className="block text-sm text-muted-foreground">Not signed yet</span>
              )}
            </p>
            <p className="text-base">
              <span className="font-semibold">Seller:</span> {loi.seller.name ?? loi.seller.email}
              {loi.sellerSignedAt ? (
                <span className="block text-sm text-success">
                  Signed {formatDate(loi.sellerSignedAt)} as "{loi.sellerSignName}"
                </span>
              ) : (
                <span className="block text-sm text-muted-foreground">Not signed yet</span>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Signed: PDF + deal room */}
      {loi.status === "SIGNED" && (
        <Card className="mt-6 border-success/50 bg-success/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <Handshake className="h-8 w-8 text-success" aria-hidden="true" />
              <p className="text-lg font-semibold">
                Both parties signed - your deal room is open.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {loi.signedPdfUrl && (
                <Button asChild variant="outline">
                  <a href={`/api/lois/${loi.id}/pdf`} target="_blank" rel="noopener noreferrer">
                    <Download aria-hidden="true" /> Signed PDF
                  </a>
                </Button>
              )}
              {loi.dealRoom && (
                <Button asChild variant="accent">
                  <Link href={`/deals/${loi.dealRoom.id}`}>Go to the deal room</Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Buyer: send draft */}
      {loi.status === "DRAFT" && isBuyer && (
        <Card className="mt-6">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-lg">
              Happy with these terms? Send the offer - the seller gets an email
              right away.
            </p>
            <form action={sendLoiAction.bind(null, loi.id)}>
              <Button type="submit" size="lg">
                Send offer to the seller
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Sign block */}
      {canSign && !(loi.status === "DRAFT" && isBuyer) && (
        <Card className="mt-6 border-primary/40">
          <CardHeader>
            <CardTitle>Accept and sign</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base text-muted-foreground">
              Signing means you accept the terms above. Once both of you have
              signed, we generate the final PDF and open a step-by-step deal
              room. Except for confidentiality and a 45-day exclusivity window,
              the LOI is non-binding.
            </p>
            <form action={signLoiAction.bind(null, loi.id)} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signName">Type your full legal name to sign</Label>
                <Input
                  id="signName"
                  name="signName"
                  required
                  minLength={3}
                  defaultValue={user.name ?? ""}
                  autoComplete="name"
                />
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-base">
                <input
                  type="checkbox"
                  name="agree"
                  required
                  className="mt-1 h-5 w-5 accent-[hsl(174,65%,20%)]"
                />
                I agree to these terms and understand my typed name is a valid
                electronic signature.
              </label>
              <Button type="submit" size="lg" className="w-full">
                Sign the Letter of Intent
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {iSigned && loi.status !== "SIGNED" && loi.status !== "DECLINED" && (
        <Card className="mt-6">
          <CardContent className="p-6 text-lg">
            You've signed. We'll email you the moment the other party signs.
          </CardContent>
        </Card>
      )}

      {/* Counter / edit terms */}
      {canCounter && (
        <details className="mt-6 rounded-lg border bg-card">
          <summary className="cursor-pointer p-5 text-lg font-semibold text-primary">
            {isSeller ? "Suggest different terms (counter-offer)" : "Change my offer"}
          </summary>
          <div className="border-t p-5">
            <p className="mb-4 text-base text-muted-foreground">
              Changing the terms clears any signatures and sends the new
              version to the other party.
            </p>
            <form action={counterLoiAction.bind(null, loi.id)} className="space-y-6">
              <LoiFormFields defaults={loi} />
              <Button type="submit" size="lg">
                {isSeller ? "Send counter-offer" : "Update and resend offer"}
              </Button>
            </form>
          </div>
        </details>
      )}

      {/* Decline */}
      {loi.status !== "SIGNED" && loi.status !== "DECLINED" && loi.status !== "DRAFT" && (
        <form action={declineLoiAction.bind(null, loi.id)} className="mt-6 text-center">
          <Button type="submit" variant="ghost" className="text-destructive">
            Decline this offer
          </Button>
        </form>
      )}

      {loi.status === "DECLINED" && isBuyer && (
        <p className="mt-6 text-center text-lg text-muted-foreground">
          This offer was declined.{" "}
          <Link
            href={`/listings/${loi.listing.slug}/loi/new`}
            className="font-semibold text-primary underline"
          >
            Write a new offer
          </Link>
        </p>
      )}
    </div>
  );
}
