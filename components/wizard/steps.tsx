import type { Listing, ListingDocument } from "@prisma/client";
import { FileText, Trash2 } from "lucide-react";
import {
  deleteListingDocument,
  publishListingAction,
  saveBasics,
  saveFinancials,
  saveTerms,
  saveVerification,
  uploadListingDocument,
} from "@/actions/listing";
import { HelpTip } from "@/components/help-tip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, GROWTH_TRENDS, US_STATES } from "@/lib/config";
import { formatDate, usd } from "@/lib/format";
import { listingCompleteness } from "@/lib/services/listings";
import { checklistIsComplete } from "@/lib/trust";

function SaveButton({ label = "Save and continue" }: { label?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
      <p className="text-base text-muted-foreground">
        Your progress is saved every time you press this button. Come back
        anytime.
      </p>
      <Button type="submit" size="lg">
        {label}
      </Button>
    </div>
  );
}

/* Step 1 - Business basics */
export function StepBasics({ listing }: { listing: Listing }) {
  return (
    <form action={saveBasics.bind(null, listing.id)} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="title">Listing headline</Label>
        <Input
          id="title"
          name="title"
          defaultValue={listing.title === "My business" ? "" : listing.title}
          placeholder='e.g. "Established HVAC company - 22 years in business"'
          maxLength={140}
        />
        <p className="text-sm text-muted-foreground">
          Don't include your business name - buyers see this before signing an
          NDA.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category">Type of business</Label>
          <Select id="category" name="category" defaultValue={listing.category ?? ""}>
            <option value="">Choose one…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="yearFounded">Year you started or bought it</Label>
          <Input
            id="yearFounded"
            name="yearFounded"
            inputMode="numeric"
            defaultValue={listing.yearFounded ?? ""}
            placeholder="e.g. 1998"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="employees">Number of employees (besides you)</Label>
          <Input
            id="employees"
            name="employees"
            inputMode="numeric"
            defaultValue={listing.employees ?? ""}
            placeholder="e.g. 6"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hours">Typical hours</Label>
          <Input
            id="hours"
            name="hours"
            defaultValue={listing.hours ?? ""}
            placeholder="e.g. Mon-Fri 8am-5pm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Describe the business</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={listing.description ?? ""}
          className="min-h-[160px]"
          placeholder="What do you do, who are your customers, what makes the business steady? Write like you're telling a neighbor. Don't include your business name, address, or phone - we hide those until an NDA is signed anyway."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reasonForSelling">Why are you selling?</Label>
        <Textarea
          id="reasonForSelling"
          name="reasonForSelling"
          defaultValue={listing.reasonForSelling ?? ""}
          className="min-h-[80px]"
          placeholder="e.g. After 30 years I'm ready to retire and want the business in good hands."
        />
        <p className="text-sm text-muted-foreground">
          Buyers trust honest answers - "retiring" is the most common one.
        </p>
      </div>

      <fieldset className="rounded-lg border p-4">
        <legend className="px-1 text-base font-semibold">
          Where is the business?
        </legend>
        <p className="text-sm text-muted-foreground">
          Only your city and state are shown publicly. The street address stays
          private until a buyer signs an NDA.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="address">Street address (kept private)</Label>
            <Input
              id="address"
              name="address"
              defaultValue={listing.address ?? ""}
              autoComplete="street-address"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="city">City</Label>
            <Input id="city" name="city" defaultValue={listing.city ?? ""} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="state">State</Label>
              <Select id="state" name="state" defaultValue={listing.state ?? ""}>
                <option value="">…</option>
                {US_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="zip">ZIP</Label>
              <Input
                id="zip"
                name="zip"
                inputMode="numeric"
                defaultValue={listing.zip ?? ""}
              />
            </div>
          </div>
        </div>
      </fieldset>

      <SaveButton />
    </form>
  );
}

/* Step 2 - Financials */
export function StepFinancials({ listing }: { listing: Listing }) {
  return (
    <form action={saveFinancials.bind(null, listing.id)} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="revenueLTM">Total sales in the last 12 months ($)</Label>
        <Input
          id="revenueLTM"
          name="revenueLTM"
          inputMode="numeric"
          defaultValue={listing.revenueLTM ?? ""}
          placeholder="e.g. 703,000"
        />
        <p className="text-sm text-muted-foreground">
          A close estimate is fine - buyers verify exact numbers later.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cashFlowLTM">
          Cash flow in the last 12 months ($)
        </Label>
        <Input
          id="cashFlowLTM"
          name="cashFlowLTM"
          inputMode="numeric"
          defaultValue={listing.cashFlowLTM ?? ""}
          placeholder="e.g. 159,000"
        />
        <HelpTip label="What counts as cash flow?">
          Roughly: what the business pays you in a year. Take your profit, then
          add back your own salary, personal perks run through the business,
          interest, and depreciation. Accountants call this SDE (seller's
          discretionary earnings). Your bookkeeper or accountant can calculate
          it from your P&L in a few minutes.
        </HelpTip>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="growthTrend">Over the last few years, sales are…</Label>
          <Select id="growthTrend" name="growthTrend" defaultValue={listing.growthTrend ?? ""}>
            <option value="">Choose one…</option>
            {GROWTH_TRENDS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="seasonality">Busy and slow seasons (optional)</Label>
          <Input
            id="seasonality"
            name="seasonality"
            defaultValue={listing.seasonality ?? ""}
            placeholder="e.g. Busiest June-September"
          />
        </div>
      </div>

      <SaveButton />
    </form>
  );
}

/* Step 3 - Deal terms */
export function StepTerms({ listing }: { listing: Listing }) {
  return (
    <form action={saveTerms.bind(null, listing.id)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="askingPrice">Asking price ($)</Label>
          <Input
            id="askingPrice"
            name="askingPrice"
            inputMode="numeric"
            defaultValue={listing.askingPrice ?? ""}
            placeholder="e.g. 350,000"
          />
          <HelpTip label="How do owners pick a price?">
            Main Street businesses usually sell for about 2 to 3 times their
            yearly cash flow. If your cash flow is $150,000, a price between
            $300,000 and $450,000 is a common starting point. Equipment,
            property, growth, and how much depends on you personally all move
            the number.
          </HelpTip>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="downPaymentDesired">
            Down payment you'd like at closing ($)
          </Label>
          <Input
            id="downPaymentDesired"
            name="downPaymentDesired"
            inputMode="numeric"
            defaultValue={listing.downPaymentDesired ?? ""}
            placeholder="e.g. 70,000"
          />
        </div>
      </div>

      <fieldset className="rounded-lg border-2 border-primary/30 bg-primary/5 p-4">
        <legend className="px-1 text-base font-semibold">
          Seller financing - strongly recommended
        </legend>
        <p className="text-base text-muted-foreground">
          Offering to receive part of the price in monthly payments roughly
          doubles your pool of buyers, and usually gets a better total price.
          You hold a lien on the business until you're fully paid.
        </p>
        <label className="mt-3 flex cursor-pointer items-center gap-3 text-base font-medium">
          <input
            type="checkbox"
            name="sellerFinancing"
            defaultChecked={listing.sellerFinancing}
            className="h-5 w-5 accent-[hsl(174,65%,20%)]"
          />
          Yes, I'm open to seller financing
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="financingTermMonths">Paid back over (months)</Label>
            <Input
              id="financingTermMonths"
              name="financingTermMonths"
              inputMode="numeric"
              defaultValue={listing.financingTermMonths ?? ""}
              placeholder="e.g. 72 (6 years)"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="financingRate">Interest rate (% per year)</Label>
            <Input
              id="financingRate"
              name="financingRate"
              inputMode="decimal"
              defaultValue={listing.financingRate ?? ""}
              placeholder="e.g. 7"
            />
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Not sure what's fair? Try the{" "}
          <a
            href="/tools/financing-calculator"
            target="_blank"
            className="font-semibold text-primary underline"
          >
            payment calculator
          </a>{" "}
          - it shows the monthly payment for any combination.
        </p>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="contingencies">
          Anything a sale would depend on? (optional)
        </Label>
        <Textarea
          id="contingencies"
          name="contingencies"
          defaultValue={listing.contingencies ?? ""}
          className="min-h-[80px]"
          placeholder="e.g. The landlord must approve a lease transfer. I'd like to keep my two technicians employed."
        />
      </div>

      <SaveButton />
    </form>
  );
}

/* Step 4 - Documents */
export function StepDocuments({
  listing,
  documents,
}: {
  listing: Listing;
  documents: ListingDocument[];
}) {
  return (
    <div className="space-y-6">
      <Alert>
        <AlertTitle>These stay private</AlertTitle>
        <AlertDescription>
          Documents are stored securely and only shown to buyers after they
          sign a confidentiality agreement (NDA). Uploading a P&L and a tax
          summary is the single biggest thing you can do to attract serious
          buyers.
        </AlertDescription>
      </Alert>

      <form
        action={uploadListingDocument.bind(null, listing.id)}
        className="space-y-4 rounded-lg border p-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="type">What is this document?</Label>
            <Select id="type" name="type" defaultValue="PANDL">
              <option value="PANDL">Profit & loss statement</option>
              <option value="BANK_STATEMENT">Bank statement</option>
              <option value="TAX_SUMMARY">Tax summary / return</option>
              <option value="OTHER">Something else</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">Choose the file</Label>
            <Input id="file" name="file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.csv,.xls,.xlsx,.doc,.docx" />
            <p className="text-sm text-muted-foreground">
              PDF, image, or spreadsheet - up to 10 MB.
            </p>
          </div>
        </div>
        <Button type="submit">Upload document</Button>
      </form>

      {documents.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {documents.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-base font-semibold">{doc.name ?? doc.type}</p>
                  <p className="text-sm text-muted-foreground">
                    Uploaded {formatDate(doc.uploadedAt)}
                    {doc.verified && " · reviewed by our team"}
                  </p>
                </div>
              </div>
              <form action={deleteListingDocument.bind(null, listing.id, doc.id)}>
                <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                  <Trash2 aria-hidden="true" /> Remove
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-end border-t pt-6">
        <Button asChild size="lg">
          <a href={`/sell/listings/${listing.id}/edit?step=5`}>Continue</a>
        </Button>
      </div>
    </div>
  );
}

/* Step 5 - Verification checklist */
export function StepVerification({ listing }: { listing: Listing }) {
  const checklist = (listing.verificationChecklist ?? {}) as Record<string, boolean>;
  const items = [
    {
      name: "identity",
      title: "I am who I say I am",
      text: "I confirm the name and email on my account are really mine, and I can show a government ID during closing.",
    },
    {
      name: "ownership",
      title: "I own this business",
      text: "I am the legal owner (or an authorized co-owner) of the business in this listing, and I have the right to sell it.",
    },
    {
      name: "compliance",
      title: "The business is in good standing",
      text: "To my knowledge the business holds its required licenses, is current on taxes, and I'm not hiding any lawsuits or major debts from buyers.",
    },
  ];
  return (
    <form action={saveVerification.bind(null, listing.id)} className="space-y-6">
      <p className="text-lg text-muted-foreground">
        Buyers on our site are asked to trust you with a life-changing
        purchase. These three promises - plus the documents you uploaded - are
        how we keep the marketplace honest. Our team reviews documents and
        adds a "Verified" badge to listings that check out.
      </p>
      <div className="space-y-4">
        {items.map((item) => (
          <label
            key={item.name}
            className="flex cursor-pointer items-start gap-4 rounded-lg border-2 p-4 text-base has-[:checked]:border-primary has-[:checked]:bg-primary/5"
          >
            <input
              type="checkbox"
              name={item.name}
              defaultChecked={Boolean(checklist[item.name])}
              className="mt-1 h-6 w-6 shrink-0 accent-[hsl(174,65%,20%)]"
            />
            <span>
              <span className="block font-semibold">{item.title}</span>
              <span className="mt-1 block text-muted-foreground">{item.text}</span>
            </span>
          </label>
        ))}
      </div>
      <SaveButton label="Save and review my listing" />
    </form>
  );
}

/* Step 6 - Review & publish */
export function StepReview({
  listing,
  documentsCount,
}: {
  listing: Listing;
  documentsCount: number;
}) {
  const missing = listingCompleteness(listing, documentsCount);
  const ready = missing.length === 0;
  const isLive = listing.status === "ACTIVE";
  return (
    <div className="space-y-6">
      <dl className="grid gap-4 rounded-lg border p-5 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Headline</dt>
          <dd className="text-lg font-semibold">{listing.title}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Category & location</dt>
          <dd className="text-lg font-semibold">
            {[listing.category, listing.city, listing.state].filter(Boolean).join(" · ") || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Asking price</dt>
          <dd className="text-lg font-semibold">{usd(listing.askingPrice)}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Yearly cash flow</dt>
          <dd className="text-lg font-semibold">{usd(listing.cashFlowLTM)}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Seller financing</dt>
          <dd className="text-lg font-semibold">
            {listing.sellerFinancing
              ? `Yes - ${listing.financingTermMonths ?? "?"} months at ${listing.financingRate ?? "?"}%`
              : "No"}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Documents uploaded</dt>
          <dd className="text-lg font-semibold">{documentsCount}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted-foreground">Verification checklist</dt>
          <dd className="text-lg font-semibold">
            {checklistIsComplete(listing.verificationChecklist) ? "Complete" : "Incomplete"}
          </dd>
        </div>
      </dl>

      {!ready && (
        <Alert variant="warning">
          <AlertTitle>A few things before you can publish</AlertTitle>
          <AlertDescription>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {isLive ? (
        <Alert variant="success">
          <AlertTitle>Your listing is live</AlertTitle>
          <AlertDescription>
            Changes you save in this wizard update the live listing right away.
          </AlertDescription>
        </Alert>
      ) : (
        <form action={publishListingAction.bind(null, listing.id)}>
          <Button type="submit" size="lg" className="w-full" disabled={!ready}>
            {ready ? "Publish my listing" : "Finish the items above to publish"}
          </Button>
          <p className="mt-3 text-center text-base text-muted-foreground">
            Buyers see your headline, category, city, and rounded financials.
            Documents and your exact address stay behind the NDA.
          </p>
        </form>
      )}
    </div>
  );
}
