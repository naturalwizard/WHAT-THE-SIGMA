import type { ListingStatus } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { approveListing } from "@/actions/admin";
import { Flash } from "@/components/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin - listings" };
export const dynamic = "force-dynamic";

const STATUSES: Array<{ value: ListingStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending review" },
  { value: "ACTIVE", label: "Active" },
  { value: "UNDER_CONTRACT", label: "Under contract" },
  { value: "SOLD", label: "Sold" },
  { value: "HIDDEN", label: "Hidden" },
  { value: "DRAFT", label: "Drafts" },
];

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: { status?: string; error?: string };
}) {
  await requireUser("ADMIN");

  const statusFilter = STATUSES.find((s) => s.value === searchParams.status)?.value;
  const listings = await prisma.listing.findMany({
    where: statusFilter && statusFilter !== "ALL" ? { status: statusFilter } : undefined,
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      seller: { select: { name: true, email: true } },
      _count: { select: { documents: true, ndas: true, adminNotes: true } },
    },
  });

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">Listings</h1>
      <div className="mt-4">
        <Flash error={searchParams.error} />
      </div>

      <nav aria-label="Filter by status" className="mt-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s.value}
            href={s.value === "ALL" ? "/admin/listings" : `/admin/listings?status=${s.value}`}
            className={cn(
              "rounded-full border-2 px-4 py-1.5 text-base font-medium",
              (searchParams.status ?? "ALL") === s.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:bg-muted",
            )}
          >
            {s.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Listing</TableHead>
              <TableHead>Seller</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Asking</TableHead>
              <TableHead>Docs</TableHead>
              <TableHead>NDAs</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.map((listing) => (
              <TableRow key={listing.id}>
                <TableCell>
                  <Link
                    href={`/admin/listings/${listing.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {listing.title}
                  </Link>
                  {listing._count.adminNotes > 0 && (
                    <Badge variant="warning" className="ml-2">
                      {listing._count.adminNotes} notes
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <span className="block">{listing.seller.name ?? "—"}</span>
                  <span className="text-sm text-muted-foreground">{listing.seller.email}</span>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      listing.status === "ACTIVE"
                        ? "success"
                        : listing.status === "PENDING"
                          ? "warning"
                          : "muted"
                    }
                  >
                    {listing.status.replace(/_/g, " ").toLowerCase()}
                  </Badge>
                  {listing.verified && (
                    <Badge variant="success" className="ml-1">
                      verified
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{usd(listing.askingPrice)}</TableCell>
                <TableCell>{listing._count.documents}</TableCell>
                <TableCell>{listing._count.ndas}</TableCell>
                <TableCell>{formatDate(listing.updatedAt)}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {listing.status === "PENDING" && (
                      <form action={approveListing.bind(null, listing.id)}>
                        <Button type="submit" size="sm">
                          Approve
                        </Button>
                      </form>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/listings/${listing.id}`}>Review</Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {listings.length === 0 && (
          <p className="p-6 text-center text-base text-muted-foreground">
            No listings with this status.
          </p>
        )}
      </div>
    </div>
  );
}
