import { FileSignature, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { signNdaAction } from "@/actions/nda";
import { Flash } from "@/components/flash";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NDA_SUMMARY_POINTS } from "@/lib/pdf/nda";

export const metadata: Metadata = { title: "Sign the confidentiality agreement" };
export const dynamic = "force-dynamic";

export default async function SignNdaPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  const user = await requireUser();
  const nda = await prisma.nDA.findUnique({
    where: { id: params.id },
    include: { listing: true },
  });
  if (!nda || nda.buyerId !== user.id) notFound();
  if (nda.status === "SIGNED") redirect(`/data-room/${nda.listingId}`);

  return (
    <div className="container max-w-3xl py-10">
      <Flash error={searchParams.error} />

      <div className="mt-4 flex items-center gap-3">
        <ShieldCheck className="h-10 w-10 text-primary" aria-hidden="true" />
        <div>
          <h1 className="text-3xl font-bold">Confidentiality agreement</h1>
          <p className="text-lg text-muted-foreground">
            for "{nda.listing.title}"
          </p>
        </div>
      </div>

      {nda.status === "DECLINED" ? (
        <Card className="mt-8">
          <CardContent className="p-6 text-lg">
            The seller declined this access request.{" "}
            <Link href="/listings" className="font-semibold text-primary underline">
              Browse other businesses
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>What you're agreeing to, in plain words</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {NDA_SUMMARY_POINTS.map((point) => (
                  <li key={point} className="flex gap-3 text-base leading-relaxed">
                    <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    {point}
                  </li>
                ))}
              </ul>
              <p className="mt-5 rounded-lg bg-muted p-4 text-base text-muted-foreground">
                When you sign, we generate the full agreement as a PDF and
                store a copy for you and the seller. You'll be able to download
                it anytime from the data room. This is a standard confidentiality
                agreement - it does not obligate you to buy anything.
              </p>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSignature className="h-6 w-6 text-primary" aria-hidden="true" />
                Sign electronically
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form action={signNdaAction.bind(null, nda.id)} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="signerName">Type your full legal name</Label>
                  <Input
                    id="signerName"
                    name="signerName"
                    required
                    minLength={3}
                    placeholder="e.g. Margaret Wilson"
                    autoComplete="name"
                    defaultValue={user.name ?? ""}
                  />
                  <p className="text-sm text-muted-foreground">
                    Typing your name here acts as your electronic signature.
                  </p>
                </div>
                <label className="flex cursor-pointer items-start gap-3 text-base">
                  <input
                    type="checkbox"
                    name="agree"
                    required
                    className="mt-1 h-5 w-5 accent-[hsl(174,65%,20%)]"
                  />
                  I have read and agree to the confidentiality agreement above,
                  and I understand my typed name is a legally valid electronic
                  signature.
                </label>
                <Button type="submit" size="lg" className="w-full">
                  Sign and unlock the data room
                </Button>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
