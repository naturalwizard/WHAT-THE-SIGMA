import type { Metadata } from "next";
import { createListingDraftAction } from "@/actions/listing";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Start a new listing" };
export const dynamic = "force-dynamic";

const STEPS = [
  "The basics - what kind of business, and where",
  "The numbers - last 12 months of sales and cash flow",
  "Your terms - price, down payment, seller financing",
  "Documents - P&L, bank statements, tax summaries",
  "Verification - three honest promises to buyers",
  "Review and publish",
];

export default async function NewListingPage() {
  await requireUser("SELLER", "ADMIN");
  return (
    <div className="container max-w-2xl py-12">
      <h1 className="text-3xl font-bold">Let's set up your listing</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Six short steps, about 15 minutes in total. Everything saves as you
        go, so you can stop and come back whenever you like. Nothing is shown
        to buyers until you press "Publish" at the end.
      </p>
      <Card className="mt-8">
        <CardContent className="p-6">
          <ol className="space-y-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-3 text-lg">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground"
                >
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <form action={createListingDraftAction} className="mt-8">
            <Button type="submit" size="lg" className="w-full">
              Start step 1
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
