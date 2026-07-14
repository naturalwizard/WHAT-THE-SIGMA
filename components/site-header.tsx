import { Menu, Store } from "lucide-react";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "./sign-out-button";

const NAV_LINKS = [
  { href: "/listings", label: "Browse businesses" },
  { href: "/sell", label: "Sell your business" },
  { href: "/tools/financing-calculator", label: "Financing calculator" },
  { href: "/pricing", label: "Pricing" },
];

export async function SiteHeader() {
  const session = await getSession();
  const user = session?.user;

  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold text-primary"
        >
          <Store className="h-6 w-6" aria-hidden="true" />
          <span>{APP_NAME}</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-base font-medium text-foreground hover:text-primary hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard">My dashboard</Link>
              </Button>
              {user.role === "ADMIN" && (
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              <SignOutButton />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/signin">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/signup">Get started</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu: native disclosure - no JS, reliable, accessible. */}
        <details className="relative lg:hidden">
          <summary
            className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-md border-2 border-border [&::-webkit-details-marker]:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </summary>
          <nav
            aria-label="Mobile navigation"
            className="absolute right-0 top-14 z-50 w-72 rounded-lg border bg-card p-4 shadow-lg"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block rounded-md px-3 py-3 text-base font-medium hover:bg-muted"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="border-t pt-2">
                {user ? (
                  <div className="space-y-1">
                    <Link
                      href="/dashboard"
                      className="block rounded-md px-3 py-3 text-base font-semibold text-primary hover:bg-muted"
                    >
                      My dashboard
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        className="block rounded-md px-3 py-3 text-base font-medium hover:bg-muted"
                      >
                        Admin
                      </Link>
                    )}
                    <div className="px-3 py-1">
                      <SignOutButton />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 px-3 py-2">
                    <Button asChild className="w-full">
                      <Link href="/signup">Get started</Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/signin">Sign in</Link>
                    </Button>
                  </div>
                )}
              </li>
            </ul>
          </nav>
        </details>
      </div>
    </header>
  );
}
