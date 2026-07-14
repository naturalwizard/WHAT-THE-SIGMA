import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { Flash } from "@/components/flash";
import { ListingCard } from "@/components/listing-card";
import { SaveSearchForm } from "@/components/save-search-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { UseMyLocation } from "@/components/use-my-location";
import { getSession } from "@/lib/auth";
import { CATEGORIES, US_STATES } from "@/lib/config";
import {
  searchListings,
  type ListingSearchFilters,
} from "@/lib/services/listings";

export const metadata: Metadata = { title: "Businesses for sale" };
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function param(sp: SearchParams, key: string): string | undefined {
  const v = sp[key];
  const s = Array.isArray(v) ? v[0] : v;
  return s || undefined;
}

function num(sp: SearchParams, key: string): number | undefined {
  const s = param(sp, key);
  if (!s) return undefined;
  const n = Number(s.replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function toFilters(sp: SearchParams): ListingSearchFilters {
  const sort = param(sp, "sort");
  return {
    q: param(sp, "q"),
    category: param(sp, "category"),
    state: param(sp, "state"),
    minPrice: num(sp, "minPrice"),
    maxPrice: num(sp, "maxPrice"),
    minCashFlow: num(sp, "minCashFlow"),
    maxCashFlow: num(sp, "maxCashFlow"),
    financing: param(sp, "financing") === "1",
    maxDaysOnMarket: num(sp, "maxDaysOnMarket"),
    lat: num(sp, "lat"),
    lng: num(sp, "lng"),
    radiusMiles: num(sp, "radius"),
    sort:
      sort === "price-asc" || sort === "price-desc" || sort === "cashflow-desc"
        ? sort
        : "newest",
  };
}

function toQueryString(sp: SearchParams): string {
  const qs = new URLSearchParams();
  for (const key of [
    "q", "category", "state", "minPrice", "maxPrice", "minCashFlow",
    "maxCashFlow", "financing", "maxDaysOnMarket", "lat", "lng", "radius", "sort",
  ]) {
    const v = param(sp, key);
    if (v) qs.set(key, v);
  }
  return qs.toString();
}

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await getSession();
  const filters = toFilters(searchParams);
  const results = await searchListings(filters);
  const queryString = toQueryString(searchParams);

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">Businesses for sale</h1>
      <p className="mt-1 text-lg text-muted-foreground">
        Every listing keeps its private details behind an NDA - what you see
        here is safe to browse.
      </p>

      <div className="mt-4">
        <Flash
          error={param(searchParams, "error")}
          success={
            param(searchParams, "savedSearch") === "1"
              ? "Search saved - we'll email you when new matches appear."
              : undefined
          }
        />
      </div>

      {/* Filters: a plain GET form - reliable, bookmarkable, no JS required. */}
      <form
        method="get"
        action="/listings"
        className="mt-6 rounded-lg border bg-card p-4"
        aria-label="Search filters"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="q">Search</Label>
            <Input
              id="q"
              name="q"
              placeholder="e.g. laundromat, HVAC, bakery…"
              defaultValue={param(searchParams, "q") ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="category">Type of business</Label>
            <Select id="category" name="category" defaultValue={param(searchParams, "category") ?? ""}>
              <option value="">All types</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="state">State</Label>
            <Select id="state" name="state" defaultValue={param(searchParams, "state") ?? ""}>
              <option value="">All states</option>
              {US_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="minPrice">Price from ($)</Label>
            <Input
              id="minPrice"
              name="minPrice"
              inputMode="numeric"
              defaultValue={param(searchParams, "minPrice") ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maxPrice">Price up to ($)</Label>
            <Input
              id="maxPrice"
              name="maxPrice"
              inputMode="numeric"
              defaultValue={param(searchParams, "maxPrice") ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="minCashFlow">Yearly cash flow of at least ($)</Label>
            <Input
              id="minCashFlow"
              name="minCashFlow"
              inputMode="numeric"
              defaultValue={param(searchParams, "minCashFlow") ?? ""}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maxDaysOnMarket">Listed within</Label>
            <Select
              id="maxDaysOnMarket"
              name="maxDaysOnMarket"
              defaultValue={param(searchParams, "maxDaysOnMarket") ?? ""}
            >
              <option value="">Any time</option>
              <option value="7">The last week</option>
              <option value="30">The last month</option>
              <option value="90">The last 3 months</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="radius">Distance from me</Label>
            <Select id="radius" name="radius" defaultValue={param(searchParams, "radius") ?? ""}>
              <option value="">Anywhere</option>
              <option value="25">Within 25 miles</option>
              <option value="50">Within 50 miles</option>
              <option value="100">Within 100 miles</option>
              <option value="250">Within 250 miles</option>
            </Select>
            <UseMyLocation
              defaultLat={param(searchParams, "lat")}
              defaultLng={param(searchParams, "lng")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sort">Sort by</Label>
            <Select id="sort" name="sort" defaultValue={param(searchParams, "sort") ?? "newest"}>
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="cashflow-desc">Cash flow: high to low</option>
            </Select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-base font-medium">
            <input
              type="checkbox"
              name="financing"
              value="1"
              defaultChecked={param(searchParams, "financing") === "1"}
              className="h-5 w-5 accent-[hsl(174,65%,20%)]"
            />
            Seller financing available
          </label>
          <div className="ml-auto flex gap-2">
            <Button asChild variant="ghost">
              <a href="/listings">Clear</a>
            </Button>
            <Button type="submit">
              <SearchIcon aria-hidden="true" /> Search
            </Button>
          </div>
        </div>
      </form>

      {session?.user && (
        <div className="mt-4">
          <SaveSearchForm queryString={queryString} />
        </div>
      )}

      <p className="mt-6 text-lg font-medium">
        {results.length === 0
          ? "No businesses match these filters yet."
          : `${results.length} ${results.length === 1 ? "business" : "businesses"} found`}
      </p>

      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((listing) => (
          <ListingCard
            key={listing.id}
            listing={listing}
            distanceMiles={listing.distanceMiles}
          />
        ))}
      </div>

      {results.length === 0 && (
        <div className="mt-4 rounded-lg border border-dashed p-8 text-center text-lg text-muted-foreground">
          Try removing a filter or two - or{" "}
          {session?.user ? (
            <>save this search above and we'll email you when a match appears.</>
          ) : (
            <>
              <a href="/signup" className="font-semibold text-primary underline">
                create a free account
              </a>{" "}
              to save this search and get email alerts.
            </>
          )}
        </div>
      )}
    </div>
  );
}
