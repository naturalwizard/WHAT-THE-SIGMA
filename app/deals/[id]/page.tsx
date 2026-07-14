import { ArrowRight, Download, Handshake, Landmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { advanceStageAction, cancelDealAction, saveNotesAction } from "@/actions/deal";
import { DealChecklist } from "@/components/deal-checklist";
import { Flash } from "@/components/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requireUser } from "@/lib/auth";
import { successFeePercent } from "@/lib/config";
import {
  DEAL_STAGES,
  DEAL_STAGE_LABELS,
  nextStage,
  parseTasks,
  phaseForStatus,
} from "@/lib/deal-tasks";
import { usd } from "@/lib/format";
import { getDealForUser } from "@/lib/services/deals";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Deal room" };
export const dynamic = "force-dynamic";

export default async function DealRoomPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string; opened?: string; saved?: string };
}) {
  const user = await requireUser();

  let deal: Awaited<ReturnType<typeof getDealForUser>>;
  try {
    deal = await getDealForUser(params.id, user);
  } catch {
    notFound();
  }
  if (!deal) notFound();

  const tasks = parseTasks(deal.tasks);
  const currentPhase = phaseForStatus(deal.status);
  const next = nextStage(deal.status);
  const stageIndex = DEAL_STAGES.indexOf(deal.status);
  const feePct = successFeePercent();

  const advanceLabel =
    deal.status === "OPEN"
      ? "Start due diligence"
      : next === "CLOSED"
        ? "Mark this deal as closed (sold)"
        : next
          ? `Move to ${DEAL_STAGE_LABELS[next]}`
          : null;

  return (
    <div className="container py-8">
      <Flash
        error={searchParams.error}
        success={
          searchParams.opened === "1"
            ? "Welcome to your deal room. Work through the checklist together - we'll email you at each milestone."
            : searchParams.saved === "1"
              ? "Notes saved."
              : undefined
        }
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Handshake className="h-10 w-10 text-primary" aria-hidden="true" />
          <div>
            <h1 className="text-3xl font-bold">Deal room</h1>
            <p className="text-lg text-muted-foreground">
              <Link
                href={`/listings/${deal.listing.slug}`}
                className="text-primary underline"
              >
                {deal.listing.title}
              </Link>{" "}
              · {deal.buyer.name ?? "Buyer"} ↔ {deal.seller.name ?? "Seller"}
            </p>
          </div>
        </div>
        <Badge
          variant={deal.status === "CLOSED" ? "success" : "secondary"}
          className="px-3 py-1 text-base"
        >
          {DEAL_STAGE_LABELS[deal.status]}
        </Badge>
      </div>

      {/* Stage progress */}
      <ol className="mt-8 grid gap-2 sm:grid-cols-5" aria-label="Deal progress">
        {DEAL_STAGES.map((stage, i) => (
          <li
            key={stage}
            aria-current={i === stageIndex ? "step" : undefined}
            className={cn(
              "rounded-lg border-2 p-3 text-center text-base font-semibold",
              i < stageIndex && "border-success/40 bg-success/10 text-success",
              i === stageIndex && "border-primary bg-primary text-primary-foreground",
              i > stageIndex && "border-border text-muted-foreground",
            )}
          >
            {DEAL_STAGE_LABELS[stage]}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {deal.status !== "CLOSED" && advanceLabel && (
            <Card className="border-primary/40">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
                <p className="text-lg">
                  {deal.status === "OPEN"
                    ? "Ready? The checklist below walks you through every step."
                    : `Finish the "${DEAL_STAGE_LABELS[deal.status]}" checklist, then continue.`}
                </p>
                <form action={advanceStageAction.bind(null, deal.id)}>
                  <Button type="submit" size="lg">
                    {advanceLabel} <ArrowRight aria-hidden="true" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {deal.status === "CLOSED" && (
            <Card className="border-success/50 bg-success/5">
              <CardContent className="p-6 text-lg">
                This deal is closed.
                {deal.listing.status === "SOLD"
                  ? " Congratulations to both of you on the handoff!"
                  : " The listing is back on the market."}
              </CardContent>
            </Card>
          )}

          <section>
            <h2 className="text-2xl font-semibold">Shared checklist</h2>
            <p className="mt-1 text-base text-muted-foreground">
              Both of you can check things off. Items are guidance, not legal
              advice - lean on your attorney and accountant.
            </p>
            <div className="mt-4">
              <DealChecklist
                dealId={deal.id}
                tasks={tasks}
                currentPhase={currentPhase}
                readOnly={deal.status === "CLOSED"}
              />
            </div>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Shared notes</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={saveNotesAction.bind(null, deal.id)} className="space-y-3">
                <Label htmlFor="notes" className="sr-only">
                  Shared notes
                </Label>
                <Textarea
                  id="notes"
                  name="notes"
                  defaultValue={deal.notes ?? ""}
                  placeholder="Keep a shared record: agreed dates, open questions, who's doing what…"
                  className="min-h-[140px]"
                />
                <Button type="submit" variant="secondary">
                  Save notes
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {deal.loi && (
            <Card>
              <CardHeader>
                <CardTitle>The agreed terms</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-base">
                <p>
                  <span className="text-muted-foreground">Price:</span>{" "}
                  <strong>{usd(deal.loi.price)}</strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Down payment:</span>{" "}
                  <strong>{usd(deal.loi.downPayment)}</strong>
                </p>
                {deal.loi.financingTermMonths && deal.loi.financingRate != null && (
                  <p>
                    <span className="text-muted-foreground">Seller note:</span>{" "}
                    <strong>
                      {usd(deal.loi.price - deal.loi.downPayment)} · {deal.loi.financingTermMonths} mo
                      · {deal.loi.financingRate}%
                    </strong>
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  {deal.loi.signedPdfUrl && (
                    <Button asChild variant="outline" size="sm">
                      <a
                        href={`/api/lois/${deal.loi.id}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download aria-hidden="true" /> Signed LOI
                      </a>
                    </Button>
                  )}
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/loi/${deal.loi.id}`}>View LOI</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="h-6 w-6 text-primary" aria-hidden="true" />
                About escrow
              </CardTitle>
            </CardHeader>
            <CardContent className="text-base leading-relaxed text-muted-foreground">
              Use a neutral escrow or closing agent (often an attorney or
              escrow company) to hold the down payment and release funds at
              closing. An integrated escrow partner is on our roadmap - for
              now, your attorney can recommend one.
              {feePct > 0 && (
                <p className="mt-3">
                  When this deal closes, a {feePct}% marketplace success fee
                  applies to the sale price.
                </p>
              )}
            </CardContent>
          </Card>

          {deal.status !== "CLOSED" && (
            <details className="rounded-lg border bg-card">
              <summary className="cursor-pointer p-4 text-base font-semibold text-destructive">
                End this deal without closing
              </summary>
              <div className="border-t p-4">
                <p className="text-base text-muted-foreground">
                  This closes the deal room and puts the listing back on the
                  market. You can't undo it.
                </p>
                <form action={cancelDealAction.bind(null, deal.id)} className="mt-3">
                  <Button type="submit" variant="destructive">
                    Yes, end the deal
                  </Button>
                </form>
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
