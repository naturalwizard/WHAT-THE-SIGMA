import { Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import { FinancingCalculator } from "@/components/financing-calculator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Seller financing calculator" };

const TIPS = [
  {
    title: "Down payments usually run 10-30%",
    text: "A meaningful down payment shows the buyer is committed. Very low down payments shift risk to the seller; very high ones shrink the buyer pool.",
  },
  {
    title: "Terms of 3-7 years are typical",
    text: "Shorter terms mean higher monthly payments the business must support. Check that the monthly payment fits comfortably inside the business's cash flow.",
  },
  {
    title: "Secure the note",
    text: "Sellers usually keep a lien (security interest) on the business assets and often ask for a personal guarantee until the note is paid off.",
  },
  {
    title: "Spell out what happens if payments stop",
    text: "Good agreements say exactly what counts as default, how much time there is to fix it, and what the seller can do next - your attorney will draft this.",
  },
  {
    title: "A standby period helps SBA deals",
    text: "If the buyer combines an SBA loan with a seller note, the bank may require the seller note to take a back seat (be 'on standby') for a while. Plan for it.",
  },
];

export default function CalculatorPage({
  searchParams,
}: {
  searchParams: { price?: string; down?: string; rate?: string; term?: string };
}) {
  const num = (v: string | undefined, fallback: number) => {
    const n = Number((v ?? "").replace(/[$,]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };

  return (
    <div className="container py-10">
      <h1 className="text-3xl font-bold">Seller financing calculator</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted-foreground">
        See the monthly payment for any price, down payment, rate, and term -
        then download the full payment schedule as a spreadsheet.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FinancingCalculator
            defaultPrice={num(searchParams.price, 350_000)}
            defaultDownPayment={num(searchParams.down, 70_000)}
            defaultRate={num(searchParams.rate, 7)}
            defaultTermMonths={num(searchParams.term, 72)}
          />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-6 w-6 text-accent" aria-hidden="true" />
              Structuring tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {TIPS.map((tip) => (
                <li key={tip.title}>
                  <p className="text-base font-semibold">{tip.title}</p>
                  <p className="text-base text-muted-foreground">{tip.text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
              This is general guidance, not legal or financial advice. Have
              your attorney and accountant review any financing agreement
              before you sign.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
