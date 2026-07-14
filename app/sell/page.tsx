import { CheckCircle2, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { createListingDraftAction } from "@/actions/listing";
import { becomeSeller } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sell your business" };
export const dynamic = "force-dynamic";

const PROMISES = [
  "No broker commission - keep what you've earned (a simple listing fee instead)",
  "Your name, address, and numbers stay private until a buyer signs an NDA",
  "Plain-language steps: listing, NDA, offer, escrow, handover",
  "Seller financing calculators and templates built in",
  "A real person to call whenever you're unsure",
];

export default async function SellPage() {
  const user = await getCurrentUser();

  return (
    <div className="container max-w-4xl py-12">
      <p className="text-base font-semibold uppercase tracking-wide text-accent">
        For owners thinking about retirement
      </p>
      <h1 className="mt-2 text-4xl font-bold leading-tight">
        Sell your business to someone who'll carry it on.
      </h1>
      <p className="mt-4 max-w-2xl text-xl leading-relaxed text-muted-foreground">
        Most owners only sell a business once. We built {""}
        the whole process to be done step by step, in plain English, at your
        pace - and you can save and come back as often as you like.
      </p>

      <ul className="mt-8 space-y-3">
        {PROMISES.map((p) => (
          <li key={p} className="flex items-start gap-3 text-lg">
            <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-success" aria-hidden="true" />
            {p}
          </li>
        ))}
      </ul>

      <Card className="mt-10">
        <CardContent className="p-6">
          {!user && (
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-lg">
                Create a free account to start your listing. It takes about 15
                minutes total, and nothing is published until you say so.
              </p>
              <Button asChild size="lg">
                <Link href="/signup">Get started free</Link>
              </Button>
            </div>
          )}
          {user && user.role === "BUYER" && (
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-lg">
                Your account is set up for buying. Add selling to your account
                and start your first listing - it's free.
              </p>
              <form action={becomeSeller}>
                <Button type="submit" size="lg">
                  Start selling
                </Button>
              </form>
            </div>
          )}
          {user && (user.role === "SELLER" || user.role === "ADMIN") && (
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-lg">
                Ready when you are. Start a new listing, or continue one from
                your dashboard.
              </p>
              <div className="flex flex-wrap gap-2">
                <form action={createListingDraftAction}>
                  <Button type="submit" size="lg">
                    Start a new listing
                  </Button>
                </form>
                <Button asChild variant="outline" size="lg">
                  <Link href="/dashboard">My dashboard</Link>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="mt-8 flex items-center gap-2 text-lg text-muted-foreground">
        <Phone className="h-5 w-5 text-primary" aria-hidden="true" />
        Rather talk it through first?{" "}
        <Link href="/concierge" className="font-semibold text-primary underline">
          Request a free call
        </Link>
      </p>
    </div>
  );
}
