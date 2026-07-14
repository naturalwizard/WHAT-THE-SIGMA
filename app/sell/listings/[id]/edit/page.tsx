import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { Progress } from "@/components/ui/progress";
import {
  StepBasics,
  StepDocuments,
  StepFinancials,
  StepReview,
  StepTerms,
  StepVerification,
} from "@/components/wizard/steps";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Set up your listing" };
export const dynamic = "force-dynamic";

const STEPS = [
  { n: 1, title: "The basics", blurb: "What kind of business is it, and where?" },
  { n: 2, title: "The numbers", blurb: "Last 12 months of sales and cash flow." },
  { n: 3, title: "Your terms", blurb: "Price, down payment, and financing." },
  { n: 4, title: "Documents", blurb: "P&L, bank statements, tax summaries." },
  { n: 5, title: "Verification", blurb: "Three honest promises to buyers." },
  { n: 6, title: "Review & publish", blurb: "Check everything and go live." },
];

export default async function ListingWizardPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { step?: string; error?: string; saved?: string; missing?: string };
}) {
  const user = await requireUser("SELLER", "ADMIN");
  const listing = await prisma.listing.findUnique({
    where: { id: params.id },
    include: { documents: { orderBy: { uploadedAt: "desc" } } },
  });
  if (!listing || (listing.sellerId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  const step = Math.min(6, Math.max(1, Number(searchParams.step) || 1));
  const current = STEPS[step - 1];

  return (
    <div className="container max-w-4xl py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-base font-semibold uppercase tracking-wide text-accent">
            Step {step} of 6
          </p>
          <h1 className="mt-1 text-3xl font-bold">{current.title}</h1>
          <p className="mt-1 text-lg text-muted-foreground">{current.blurb}</p>
        </div>
        <Link
          href={`/sell/listings/${listing.id}`}
          className="text-base font-semibold text-primary underline"
        >
          Exit - my progress is saved
        </Link>
      </div>

      <div className="mt-5">
        <Progress
          value={(step / 6) * 100}
          aria-label={`Step ${step} of 6`}
        />
      </div>

      <nav aria-label="Listing steps" className="mt-4 flex flex-wrap gap-2">
        {STEPS.map((s) => (
          <Link
            key={s.n}
            href={`/sell/listings/${listing.id}/edit?step=${s.n}`}
            aria-current={s.n === step ? "step" : undefined}
            className={cn(
              "rounded-full border-2 px-4 py-1.5 text-base font-medium",
              s.n === step
                ? "border-primary bg-primary text-primary-foreground"
                : s.n <= listing.draftStep
                  ? "border-primary/40 text-primary hover:bg-primary/5"
                  : "border-border text-muted-foreground",
            )}
          >
            {s.n}. {s.title}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        <Flash
          error={searchParams.error}
          success={searchParams.saved === "1" ? "Saved." : undefined}
        />
      </div>

      <div className="mt-6 rounded-lg border bg-card p-6">
        {step === 1 && <StepBasics listing={listing} />}
        {step === 2 && <StepFinancials listing={listing} />}
        {step === 3 && <StepTerms listing={listing} />}
        {step === 4 && (
          <StepDocuments listing={listing} documents={listing.documents} />
        )}
        {step === 5 && <StepVerification listing={listing} />}
        {step === 6 && (
          <StepReview listing={listing} documentsCount={listing.documents.length} />
        )}
      </div>

      <p className="mt-6 text-center text-base text-muted-foreground">
        Stuck on anything?{" "}
        <Link href="/concierge" className="font-semibold text-primary underline">
          Ask a real person for help
        </Link>{" "}
        - it's free.
      </p>
    </div>
  );
}
