import type { Listing } from "@prisma/client";
import { BadgeCheck, MapPin, Store } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { daysSince, usd } from "@/lib/format";

export function ListingCard({
  listing,
  distanceMiles,
}: {
  listing: Listing & { _count?: { documents: number } };
  distanceMiles?: number;
}) {
  const days = daysSince(listing.publishedAt);
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            {listing.verified && (
              <Badge variant="success">
                <BadgeCheck aria-hidden="true" /> Verified
              </Badge>
            )}
            {listing.sellerFinancing && (
              <Badge variant="secondary">Seller financing</Badge>
            )}
            {listing.status === "UNDER_CONTRACT" && (
              <Badge variant="warning">Under contract</Badge>
            )}
          </div>
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug">
          <Link
            href={`/listings/${listing.slug}`}
            className="hover:text-primary hover:underline"
          >
            {listing.title}
          </Link>
        </h3>

        <p className="mt-1 flex items-center gap-1 text-base text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          {[listing.city, listing.state].filter(Boolean).join(", ") || "United States"}
          {distanceMiles != null && (
            <span className="ml-1 text-sm">({distanceMiles} mi away)</span>
          )}
          {listing.category && <span className="ml-1">· {listing.category}</span>}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-4">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">Asking price</dt>
            <dd className="text-lg font-bold text-foreground">
              {usd(listing.askingPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              Yearly cash flow
            </dt>
            <dd className="text-lg font-bold text-foreground">
              {usd(listing.cashFlowLTM)}
            </dd>
          </div>
        </dl>

        {days != null && (
          <p className="mt-3 text-sm text-muted-foreground">
            {days === 0 ? "Listed today" : `On the market ${days} ${days === 1 ? "day" : "days"}`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
