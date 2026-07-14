import { BellPlus } from "lucide-react";
import { createSavedSearch } from "@/actions/search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Saves the current filters; new matching listings trigger email alerts. */
export function SaveSearchForm({ queryString }: { queryString: string }) {
  return (
    <form
      action={createSavedSearch}
      className="flex flex-col gap-2 rounded-lg border bg-card p-4 sm:flex-row sm:items-end"
    >
      <input type="hidden" name="params" value={queryString} />
      <div className="flex-1 space-y-1.5">
        <Label htmlFor="search-name">Save this search and get email alerts</Label>
        <Input
          id="search-name"
          name="name"
          placeholder='e.g. "HVAC businesses near me"'
          required
          maxLength={80}
        />
      </div>
      <Button type="submit" variant="secondary">
        <BellPlus aria-hidden="true" /> Save search
      </Button>
    </form>
  );
}
