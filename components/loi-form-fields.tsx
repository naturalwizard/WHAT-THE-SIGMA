import type { LOI } from "@prisma/client";
import { HelpTip } from "@/components/help-tip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CONTINGENCY_OPTIONS } from "@/lib/config";

/**
 * Shared LOI term fields, used when writing a new offer and when
 * counter-offering. Server-rendered; posts to a server action.
 */
export function LoiFormFields({
  defaults,
}: {
  defaults?: Partial<
    Pick<
      LOI,
      | "price"
      | "structure"
      | "downPayment"
      | "financingTermMonths"
      | "financingRate"
      | "contingencies"
      | "timelineNotes"
    >
  >;
}) {
  const hasFinancing =
    defaults?.financingTermMonths != null || defaults?.financingRate != null;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="price">Your offer price ($)</Label>
          <Input
            id="price"
            name="price"
            inputMode="numeric"
            required
            defaultValue={defaults?.price ?? ""}
            placeholder="e.g. 350,000"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="downPayment">Down payment at closing ($)</Label>
          <Input
            id="downPayment"
            name="downPayment"
            inputMode="numeric"
            defaultValue={defaults?.downPayment ?? ""}
            placeholder="e.g. 70,000"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="structure">How the purchase is structured</Label>
        <Select id="structure" name="structure" defaultValue={defaults?.structure ?? "ASSET"}>
          <option value="ASSET">Asset purchase (most common for small businesses)</option>
          <option value="STOCK">Stock/equity purchase (buy the company itself)</option>
          <option value="MIX">Mix / decide later with attorneys</option>
        </Select>
        <HelpTip>
          In an asset purchase you buy the equipment, name, and customer list -
          not the legal company - which usually protects you from its old
          liabilities. Most Main Street deals are asset purchases. Your
          attorney can help you choose.
        </HelpTip>
      </div>

      <fieldset className="rounded-lg border p-4">
        <legend className="px-1 text-base font-semibold">Seller financing</legend>
        <label className="flex cursor-pointer items-center gap-3 text-base">
          <input
            type="checkbox"
            name="sellerFinancing"
            defaultChecked={hasFinancing}
            className="h-5 w-5 accent-[hsl(174,65%,20%)]"
          />
          Part of the price will be paid over time to the seller
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="financingTermMonths">Over how many months?</Label>
            <Input
              id="financingTermMonths"
              name="financingTermMonths"
              inputMode="numeric"
              defaultValue={defaults?.financingTermMonths ?? ""}
              placeholder="e.g. 72"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="financingRate">Interest rate (% per year)</Label>
            <Input
              id="financingRate"
              name="financingRate"
              inputMode="decimal"
              defaultValue={defaults?.financingRate ?? ""}
              placeholder="e.g. 7"
            />
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-base font-semibold">
          Conditions that must be met before closing
        </legend>
        <p className="mt-1 text-sm text-muted-foreground">
          These protect you. Check everything that applies - most buyers keep
          the first two at a minimum.
        </p>
        <div className="mt-3 space-y-3">
          {CONTINGENCY_OPTIONS.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-start gap-3 text-base leading-relaxed"
            >
              <input
                type="checkbox"
                name="contingencies"
                value={option}
                defaultChecked={
                  defaults?.contingencies?.includes(option) ??
                  (option === CONTINGENCY_OPTIONS[0] || option === CONTINGENCY_OPTIONS[1])
                }
                className="mt-1 h-5 w-5 shrink-0 accent-[hsl(174,65%,20%)]"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="timelineNotes">Timeline and anything else (optional)</Label>
        <Textarea
          id="timelineNotes"
          name="timelineNotes"
          defaultValue={defaults?.timelineNotes ?? ""}
          placeholder="e.g. I'd like to complete due diligence within 45 days and close within 90. I'm asking the seller to stay on for 4 weeks of training."
        />
      </div>
    </div>
  );
}
