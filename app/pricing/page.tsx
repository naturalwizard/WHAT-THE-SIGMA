import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { successFeePercent, verifiedUpgradePriceCents } from "@/lib/config";
import { usdFromCents } from "@/lib/format";

export const metadata: Metadata = { title: "Pricing" };
export const dynamic = "force-dynamic";

export default function PricingPage() {
  const upgradePrice = usdFromCents(verifiedUpgradePriceCents());
  const feePct = successFeePercent();

  const tiers = [
    {
      name: "Free listing",
      price: "$0",
      note: "Everything you need to sell",
      cta: { label: "Start free", href: "/sell" },
      highlight: false,
      features: [
        "Full listing with private data room",
        "NDA and Letter of Intent tools with signed PDFs",
        "Deal room with step-by-step checklists",
        "Seller financing calculator",
        "Email support and concierge help",
      ],
    },
    {
      name: "Verified listing",
      price: upgradePrice,
      note: "One-time payment per listing",
      cta: { label: "Upgrade from your listing page", href: "/dashboard" },
      highlight: true,
      features: [
        "Everything in Free",
        "Our team reviews your documents",
        "\"Verified\" trust badge on your listing",
        "Priority placement in search results",
        "Buyers are 3-4x more likely to reach out to verified listings",
      ],
    },
  ];

  return (
    <div className="container max-w-4xl py-12">
      <h1 className="text-center text-4xl font-bold">Simple, honest pricing</h1>
      <p className="mx-auto mt-3 max-w-2xl text-center text-xl text-muted-foreground">
        No broker commissions. List free, upgrade if you want the extra trust
        signal{feePct > 0 ? `, and pay a ${feePct}% fee only when your business actually sells` : ""}.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {tiers.map((tier) => (
          <Card
            key={tier.name}
            className={tier.highlight ? "border-2 border-primary shadow-md" : ""}
          >
            <CardHeader>
              {tier.highlight && (
                <Badge className="w-fit" variant="default">
                  Most popular
                </Badge>
              )}
              <CardTitle className="text-2xl">{tier.name}</CardTitle>
              <p>
                <span className="text-4xl font-bold">{tier.price}</span>
                <span className="ml-2 text-base text-muted-foreground">{tier.note}</span>
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-base">
                    <Check className="mt-1 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                size="lg"
                variant={tier.highlight ? "default" : "outline"}
                className="mt-6 w-full"
              >
                <Link href={tier.cta.href}>{tier.cta.label}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-12 space-y-6">
        <h2 className="text-2xl font-semibold">Common questions</h2>
        <div>
          <p className="text-lg font-semibold">Why is it so much cheaper than a broker?</p>
          <p className="mt-1 text-base text-muted-foreground">
            Brokers typically charge 8-12% of the sale price - $28,000 or more
            on a typical $350,000 sale. We give you the tools, templates, and
            checklists to run the process yourself with your own attorney and
            accountant, and connect you directly with individual buyers.
          </p>
        </div>
        <div>
          <p className="text-lg font-semibold">Is anything charged to buyers?</p>
          <p className="mt-1 text-base text-muted-foreground">
            No. Browsing, NDAs, offers, and the deal room are free for buyers.
          </p>
        </div>
        <div>
          <p className="text-lg font-semibold">How do payments work?</p>
          <p className="mt-1 text-base text-muted-foreground">
            Card payments are processed securely by Stripe. We never see or
            store your card number.
          </p>
        </div>
      </div>
    </div>
  );
}
