import {
  BadgeCheck,
  Calculator,
  FileSignature,
  HandshakeIcon,
  Heart,
  Lock,
  Phone,
  Search,
  Store,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { APP_NAME } from "@/lib/config";

const SELLER_STEPS = [
  {
    title: "Tell us about your business",
    text: "A step-by-step form in plain language. Save anytime and come back - no rush.",
  },
  {
    title: "Buyers sign an NDA first",
    text: "Your financials and even your business name stay private until a buyer signs a confidentiality agreement.",
  },
  {
    title: "Close with a clear checklist",
    text: "Written offer, due diligence, escrow, and handover - every step spelled out, with your advisors involved.",
  },
];

const BUYER_STEPS = [
  {
    title: "Search real local businesses",
    text: "Filter by location, price, cash flow, and seller financing. Save a search and get email alerts.",
  },
  {
    title: "See the real numbers",
    text: "Sign the NDA online in minutes and get access to the documents behind each listing.",
  },
  {
    title: "Make a fair offer",
    text: "Our Letter of Intent builder helps you propose price, down payment, and financing terms.",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b bg-card">
        <div className="container grid gap-10 py-14 md:grid-cols-2 md:items-center md:py-20">
          <div>
            <p className="text-base font-semibold uppercase tracking-wide text-accent">
              For owners ready to retire - and buyers ready to build
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-tight md:text-5xl">
              Hand your business to someone who will care for it.
            </h1>
            <p className="mt-5 max-w-xl text-xl leading-relaxed text-muted-foreground">
              You spent decades building it. {APP_NAME} helps you sell it
              directly to a serious individual buyer - no pushy brokers, no
              10% commission, and seller financing handled step by step.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/sell">I want to sell my business</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/listings">I'm looking to buy</Link>
              </Button>
            </div>
            <p className="mt-6 flex items-center gap-2 text-base text-muted-foreground">
              <Phone className="h-5 w-5 text-primary" aria-hidden="true" />
              Prefer to talk it through?{" "}
              <Link href="/concierge" className="font-semibold text-primary underline">
                Request a call from a real person
              </Link>
            </p>
          </div>
          <div className="grid gap-4">
            <Card>
              <CardContent className="flex items-start gap-4 p-5">
                <Lock className="mt-1 h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-semibold">Private until you say so</h2>
                  <p className="text-base text-muted-foreground">
                    Financials and documents unlock only after a buyer signs an
                    NDA. Employees and customers won't find out from us.
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-start gap-4 p-5">
                <Calculator className="mt-1 h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-semibold">Seller financing, made simple</h2>
                  <p className="text-base text-muted-foreground">
                    About 6 in 10 small-business sales involve seller financing.
                    Our calculator and templates make the monthly numbers clear.
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-start gap-4 p-5">
                <BadgeCheck className="mt-1 h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-semibold">Verified, serious people</h2>
                  <p className="text-base text-muted-foreground">
                    Listings earn trust badges as owners verify identity,
                    ownership, and documents. No anonymous tire-kickers.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Market context */}
      <section aria-label="Market facts" className="border-b bg-primary text-primary-foreground">
        <div className="container grid gap-6 py-8 text-center sm:grid-cols-3">
          <div>
            <p className="text-3xl font-bold">~10 million</p>
            <p className="text-base opacity-90">
              US businesses changing hands as boomer owners retire
            </p>
          </div>
          <div>
            <p className="text-3xl font-bold">$350,000</p>
            <p className="text-base opacity-90">median small-business sale price</p>
          </div>
          <div>
            <p className="text-3xl font-bold">60%</p>
            <p className="text-base opacity-90">of sellers are open to seller financing</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container py-14">
        <h2 className="text-center text-3xl font-bold">How it works</h2>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2 text-xl font-semibold text-primary">
              <Store className="h-6 w-6" aria-hidden="true" /> If you're selling
            </h3>
            <ol className="mt-4 space-y-4">
              {SELLER_STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-lg font-semibold">{step.title}</p>
                    <p className="text-base text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Button asChild className="mt-6" size="lg">
              <Link href="/sell">Start your listing</Link>
            </Button>
          </div>
          <div>
            <h3 className="flex items-center gap-2 text-xl font-semibold text-primary">
              <Search className="h-6 w-6" aria-hidden="true" /> If you're buying
            </h3>
            <ol className="mt-4 space-y-4">
              {BUYER_STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold text-accent-foreground"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-lg font-semibold">{step.title}</p>
                    <p className="text-base text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Button asChild variant="outline" className="mt-6" size="lg">
              <Link href="/listings">Browse businesses for sale</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Tools */}
      <section className="border-t bg-card py-14">
        <div className="container grid gap-8 md:grid-cols-3">
          <div className="flex items-start gap-4">
            <FileSignature className="mt-1 h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-semibold">NDAs & offers built in</h3>
              <p className="text-base text-muted-foreground">
                Plain-language NDA and Letter of Intent templates, signed
                online, stored as PDFs for both sides.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <HandshakeIcon className="mt-1 h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-semibold">A deal room to the finish</h3>
              <p className="text-base text-muted-foreground">
                Due diligence, escrow, and handover checklists keep both sides
                moving - most deals close in about 5 to 6 months.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Heart className="mt-1 h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-semibold">Real human help</h3>
              <p className="text-base text-muted-foreground">
                Stuck on a step? Our concierge team will walk you through it by
                phone - at no charge.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
