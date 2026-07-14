/**
 * Scheduled notifications - run with `npm run notify` (cron it in production,
 * e.g. hourly):
 *   1. Reminds sellers about unfinished draft listings.
 *   2. Emails saved-search alerts when new matching listings go live.
 */
import { PrismaClient, type Listing } from "@prisma/client";
import { appUrl } from "../lib/config";
import { sendEmail } from "../lib/email";
import {
  listingReminderEmail,
  savedSearchAlertEmail,
} from "../lib/email/templates";
import { usd } from "../lib/format";

const prisma = new PrismaClient();

const DAY_MS = 24 * 60 * 60 * 1000;

async function sendDraftReminders(): Promise<number> {
  const staleDrafts = await prisma.listing.findMany({
    where: {
      status: "DRAFT",
      updatedAt: { lt: new Date(Date.now() - 2 * DAY_MS) },
      OR: [
        { lastReminderAt: null },
        { lastReminderAt: { lt: new Date(Date.now() - 3 * DAY_MS) } },
      ],
    },
    include: { seller: true },
    take: 100,
  });

  for (const listing of staleDrafts) {
    await sendEmail(
      listingReminderEmail(
        listing.seller.email,
        listing.title,
        Math.min(listing.draftStep, 6),
        `${appUrl()}/sell/listings/${listing.id}/edit?step=${Math.min(listing.draftStep, 6)}`,
      ),
    );
    await prisma.listing.update({
      where: { id: listing.id },
      data: { lastReminderAt: new Date() },
    });
  }
  return staleDrafts.length;
}

function matchesParams(listing: Listing, params: Record<string, string>): boolean {
  if (params.category && listing.category !== params.category) return false;
  if (params.state && listing.state !== params.state) return false;
  if (params.financing === "1" && !listing.sellerFinancing) return false;
  const asking = listing.askingPrice ?? Infinity;
  if (params.minPrice && asking < Number(params.minPrice)) return false;
  if (params.maxPrice && asking > Number(params.maxPrice)) return false;
  const cashFlow = listing.cashFlowLTM ?? 0;
  if (params.minCashFlow && cashFlow < Number(params.minCashFlow)) return false;
  if (params.q) {
    const haystack = `${listing.title} ${listing.description ?? ""} ${listing.category ?? ""}`.toLowerCase();
    if (!haystack.includes(params.q.toLowerCase())) return false;
  }
  return true;
}

async function sendSavedSearchAlerts(): Promise<number> {
  const searches = await prisma.savedSearch.findMany({
    where: { alertsEnabled: true },
    include: { user: true },
    take: 500,
  });

  let sent = 0;
  for (const search of searches) {
    const since = search.lastAlertAt ?? search.createdAt;
    const fresh = await prisma.listing.findMany({
      where: { status: "ACTIVE", publishedAt: { gt: since } },
      orderBy: { publishedAt: "desc" },
      take: 50,
    });
    const params = (search.params ?? {}) as Record<string, string>;
    const matches = fresh.filter((l) => matchesParams(l, params)).slice(0, 10);

    if (matches.length > 0) {
      await sendEmail(
        savedSearchAlertEmail(
          search.user.email,
          search.name,
          matches.map((l) => ({
            title: l.title,
            url: `${appUrl()}/listings/${l.slug}`,
            price: usd(l.askingPrice),
          })),
        ),
      );
      sent += 1;
    }
    await prisma.savedSearch.update({
      where: { id: search.id },
      data: { lastAlertAt: new Date() },
    });
  }
  return sent;
}

async function main() {
  const reminders = await sendDraftReminders();
  console.log(`[notify] sent ${reminders} draft listing reminder(s)`);
  const alerts = await sendSavedSearchAlerts();
  console.log(`[notify] sent ${alerts} saved-search alert(s)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
