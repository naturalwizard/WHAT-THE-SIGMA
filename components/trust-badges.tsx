import { BadgeCheck, CircleDashed, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { trustBadges, trustScore, type TrustInput } from "@/lib/trust";

/** Trust panel on the listing page: score + which checks the listing passed. */
export function TrustBadges({ input }: { input: TrustInput }) {
  const score = trustScore(input);
  const badges = trustBadges(input);
  return (
    <div>
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
        <span className="text-lg font-semibold">Trust check</span>
        <Badge variant={score >= 70 ? "success" : score >= 40 ? "warning" : "muted"}>
          {score}/100
        </Badge>
      </div>
      <ul className="mt-3 space-y-2">
        {badges.map((b) => (
          <li key={b.label} className="flex items-center gap-2 text-base">
            {b.earned ? (
              <BadgeCheck className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <CircleDashed
                className="h-5 w-5 shrink-0 text-muted-foreground/60"
                aria-hidden="true"
              />
            )}
            <span className={b.earned ? "" : "text-muted-foreground"}>{b.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
