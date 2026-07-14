import { FileSignature } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createLoiAction } from "@/actions/loi";
import { Flash } from "@/components/flash";
import { LoiFormFields } from "@/components/loi-form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { usd } from "@/lib/format";

export const metadata: Metadata = { title: "Write your offer" };
export const dynamic = "force-dynamic";

export default async function NewLoiPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { error?: string };
}) {
  const user = await requireUser();
  const listing = await prisma.listing.findUnique({
    where: { slug: params.slug },
  });
  if (!listing) notFound();

  const nda = await prisma.nDA.findUnique({
    where: { listingId_buyerId: { listingId: listing.id, buyerId: user.id } },
  });
  if (nda?.status !== "SIGNED") {
    redirect(`/listings/${listing.slug}?error=Sign+the+NDA+before+making+an+offer`);
  }

  const existing = await prisma.lOI.findUnique({
    where: { listingId_buyerId: { listingId: listing.id, buyerId: user.id } },
  });
  if (existing && existing.status !== "DECLINED") {
    redirect(`/loi/${existing.id}`);
  }

  return (
    <div className="container max-w-3xl py-10">
      <Flash error={searchParams.error} />

      <div className="mt-4 flex items-center gap-3">
        <FileSignature className="h-10 w-10 text-primary" aria-hidden="true" />
        <div>
          <h1 className="text-3xl font-bold">Write your offer</h1>
          <p className="text-lg text-muted-foreground">
            A Letter of Intent for "{listing.title}"
          </p>
        </div>
      </div>

      <Card className="mt-6">
        <CardContent className="p-5 text-base text-muted-foreground">
          The seller is asking <strong className="text-foreground">{usd(listing.askingPrice)}</strong>
          {listing.sellerFinancing && listing.downPaymentDesired != null && (
            <>
              {" "}
              with about{" "}
              <strong className="text-foreground">{usd(listing.downPaymentDesired)}</strong> down
              and the rest seller-financed
              {listing.financingTermMonths ? ` over ${listing.financingTermMonths} months` : ""}
              {listing.financingRate != null ? ` at ${listing.financingRate}%` : ""}
            </>
          )}
          . An LOI is mostly non-binding: it records the terms you both intend
          to move forward with while you verify the details.
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Your proposed terms</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={createLoiAction.bind(null, listing.slug, listing.id)}
            className="space-y-6"
          >
            <LoiFormFields
              defaults={{
                price: listing.askingPrice ?? undefined,
                downPayment: listing.downPaymentDesired ?? undefined,
                financingTermMonths: listing.sellerFinancing
                  ? listing.financingTermMonths
                  : null,
                financingRate: listing.sellerFinancing ? listing.financingRate : null,
              }}
            />
            <Button type="submit" size="lg" className="w-full">
              Save my offer (you'll review it before sending)
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
