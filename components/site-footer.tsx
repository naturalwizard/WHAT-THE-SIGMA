import Link from "next/link";
import { APP_NAME } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-card">
      <div className="container grid gap-8 py-10 md:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-primary">{APP_NAME}</p>
          <p className="mt-2 max-w-xs text-base text-muted-foreground">
            Helping longtime owners hand their business to the right person -
            safely, simply, and on fair terms.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-base">
          <Link className="py-1 hover:underline" href="/listings">
            Browse businesses
          </Link>
          <Link className="py-1 hover:underline" href="/sell">
            Sell your business
          </Link>
          <Link className="py-1 hover:underline" href="/tools/financing-calculator">
            Financing calculator
          </Link>
          <Link className="py-1 hover:underline" href="/pricing">
            Pricing
          </Link>
          <Link className="py-1 hover:underline" href="/concierge">
            Talk to a person
          </Link>
        </nav>
        <div className="text-sm leading-relaxed text-muted-foreground">
          <p>
            {APP_NAME} is a marketplace. We are not a business broker, law
            firm, or lender, and nothing on this site is legal, tax, or
            financial advice. Please work with your own attorney and
            accountant on any sale.
          </p>
          <p className="mt-3">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
