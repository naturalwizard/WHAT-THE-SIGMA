import {
  Activity,
  FileSignature,
  Handshake,
  ShieldAlert,
  Store,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { resolveConciergeRequest } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

function avgDays(pairs: Array<{ from: Date | null; to: Date }>): string {
  const diffs = pairs
    .filter((p): p is { from: Date; to: Date } => p.from != null)
    .map((p) => (p.to.getTime() - p.from.getTime()) / (1000 * 60 * 60 * 24))
    .filter((d) => d >= 0);
  if (diffs.length === 0) return "—";
  const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  return `${avg.toFixed(1)} days`;
}

export default async function AdminPage() {
  await requireUser("ADMIN");

  const [
    userCount,
    activeListings,
    pendingListings,
    signedNdas,
    signedLois,
    openDeals,
    byCategory,
    ndasWithListing,
    loisWithListing,
    conciergeRequests,
    recentAudit,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.listing.count({ where: { status: "ACTIVE" } }),
    prisma.listing.count({ where: { status: "PENDING" } }),
    prisma.nDA.count({ where: { status: "SIGNED" } }),
    prisma.lOI.count({ where: { status: "SIGNED" } }),
    prisma.dealRoom.count({ where: { status: { not: "CLOSED" } } }),
    prisma.listing.groupBy({
      by: ["category"],
      where: { status: { in: ["ACTIVE", "UNDER_CONTRACT", "SOLD"] } },
      _count: { _all: true },
      _avg: { askingPrice: true },
    }),
    prisma.nDA.findMany({
      select: { createdAt: true, listing: { select: { publishedAt: true } } },
      take: 500,
      orderBy: { createdAt: "desc" },
    }),
    prisma.lOI.findMany({
      where: { status: { not: "DRAFT" } },
      select: { createdAt: true, listing: { select: { publishedAt: true } } },
      take: 500,
      orderBy: { createdAt: "desc" },
    }),
    prisma.conciergeRequest.findMany({
      where: { status: "NEW" },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { actor: { select: { name: true, email: true } } },
    }),
  ]);

  const stats = [
    { icon: Users, label: "Users", value: userCount },
    { icon: Store, label: "Live listings", value: activeListings },
    { icon: ShieldAlert, label: "Pending review", value: pendingListings },
    { icon: FileSignature, label: "NDAs signed", value: signedNdas },
    { icon: Handshake, label: "LOIs signed", value: signedLois },
    { icon: Activity, label: "Open deals", value: openDeals },
  ];

  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Admin dashboard</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/listings">Review listings</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/users">Manage users</Link>
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <s.icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <p className="mt-2 text-2xl font-bold">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Funnel speed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-base">
            <p className="flex justify-between">
              <span className="text-muted-foreground">Average time from publish to NDA request</span>
              <strong>
                {avgDays(
                  ndasWithListing.map((n) => ({
                    from: n.listing.publishedAt,
                    to: n.createdAt,
                  })),
                )}
              </strong>
            </p>
            <p className="flex justify-between">
              <span className="text-muted-foreground">Average time from publish to first LOI</span>
              <strong>
                {avgDays(
                  loisWithListing.map((l) => ({
                    from: l.listing.publishedAt,
                    to: l.createdAt,
                  })),
                )}
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Listings by category</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Count</TableHead>
                  <TableHead>Avg asking</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {byCategory
                  .sort((a, b) => b._count._all - a._count._all)
                  .map((row) => (
                    <TableRow key={row.category ?? "uncategorized"}>
                      <TableCell>{row.category ?? "Uncategorized"}</TableCell>
                      <TableCell>{row._count._all}</TableCell>
                      <TableCell>
                        {usd(row._avg.askingPrice ? Math.round(row._avg.askingPrice) : null)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Concierge inbox ({conciergeRequests.length} new)</CardTitle>
          </CardHeader>
          <CardContent>
            {conciergeRequests.length === 0 ? (
              <p className="text-base text-muted-foreground">All caught up.</p>
            ) : (
              <ul className="divide-y">
                {conciergeRequests.map((req) => (
                  <li key={req.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-base font-semibold">
                        {req.name} · {req.topic}
                      </p>
                      <form action={resolveConciergeRequest.bind(null, req.id)}>
                        <Button type="submit" size="sm" variant="outline">
                          Mark done
                        </Button>
                      </form>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {req.email}
                      {req.phone ? ` · ${req.phone}` : ""} · {formatDate(req.createdAt)}
                    </p>
                    <p className="mt-1 text-base">{req.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent admin actions</CardTitle>
          </CardHeader>
          <CardContent>
            {recentAudit.length === 0 ? (
              <p className="text-base text-muted-foreground">No actions logged yet.</p>
            ) : (
              <ul className="space-y-2">
                {recentAudit.map((log) => (
                  <li key={log.id} className="text-base">
                    <span className="font-mono text-sm">{log.action}</span>{" "}
                    <span className="text-muted-foreground">
                      by {log.actor.name ?? log.actor.email} · {formatDate(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
