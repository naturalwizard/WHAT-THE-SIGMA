import { NextResponse, type NextRequest } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

/** Routes that require a signed-in user (role checks happen server-side). */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/sell",
  "/admin",
  "/deals",
  "/data-room",
  "/ndas",
  "/loi",
  "/buyer",
];

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

function hasSessionCookie(req: NextRequest): boolean {
  return Boolean(
    req.cookies.get("next-auth.session-token") ??
      req.cookies.get("__Secure-next-auth.session-token"),
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = clientIp(req);

  // Rate limits: tight on auth endpoints, generous on everything else.
  const isAuthPath = pathname.startsWith("/api/auth");
  const rl = isAuthPath
    ? rateLimit(`auth:${ip}`, 30, 60_000)
    : rateLimit(`page:${ip}`, 300, 60_000);
  if (!rl.ok) {
    return new NextResponse("Too many requests. Please slow down.", {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSeconds || 60) },
    });
  }

  // Auth gate: cheap cookie check here; real session + role checks run
  // in every server component/action via requireUser().
  const needsAuth = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (needsAuth && !hasSessionCookie(req)) {
    const signin = new URL("/signin", req.url);
    signin.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signin);
  }

  const res = NextResponse.next();
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return res;
}

export const config = {
  matcher: [
    // Everything except static assets.
    "/((?!_next/static|_next/image|favicon.ico|robots.txt).*)",
  ],
};
