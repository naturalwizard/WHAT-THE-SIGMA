# CLAUDE.md - AI Assistant Guide for WHAT-THE-SIGMA (MainStreet Handoff)

**Last Updated**: 2026-07-14
**Repository**: naturalwizard/WHAT-THE-SIGMA
**Status**: MVP implemented ("MainStreet Handoff")

---

## Repository Overview

### Purpose
**MainStreet Handoff** - a mobile-first marketplace that helps older
small-business owners sell their local businesses directly to individual
buyers, with verified listings, click-to-sign NDAs/LOIs (PDF generation),
a staged deal room, and built-in seller-financing tools. See `README.md`
for the product walkthrough and architecture diagram.

### Technology Stack
- **Language**: TypeScript (strict)
- **Framework**: Next.js 14 (App Router) + React 18, server actions for mutations
- **UI**: Tailwind CSS + shadcn/ui-style components in `components/ui/` (hand-maintained, sized up for older users)
- **ORM/DB**: Prisma 5 + PostgreSQL
- **Auth**: NextAuth v4 (credentials + email magic link), JWT sessions, Prisma adapter
- **PDFs**: pdf-lib (`lib/pdf/`)
- **Storage**: local driver (dev, `.uploads/`) or S3-compatible via `STORAGE_DRIVER` (`lib/storage/`)
- **Email**: provider-agnostic (`console` | `smtp` | `resend`) in `lib/email/`
- **Payments**: Stripe Checkout + webhook; mock mode when keys are unset
- **Testing**: Vitest - `tests/unit` (pure logic) and `tests/integration` (DB-gated, self-skipping)
- **Deploy**: Dockerfile + docker-compose (app + Postgres)

---

## Codebase Structure

```
app/            pages + API routes (App Router)
actions/        "use server" functions: parse form -> auth -> service -> redirect
components/     UI components; primitives in components/ui/
lib/            config, auth, db, finance, csv, redact, trust, rate-limit, geo
lib/services/   business logic (listings, ndas, lois, deals) - the testable core
lib/pdf/        PdfBuilder + NDA/LOI templates
lib/email/      mailer interface + all email templates
lib/storage/    private file storage with signed download URLs
prisma/         schema.prisma, migrations/, seed.ts (idempotent, demo accounts)
scripts/        notify.ts (draft reminders + saved-search alerts)
tests/          unit/ and integration/
middleware.ts   rate limiting + auth-cookie redirects + security headers
```

### Key files
- **Data model**: `prisma/schema.prisma`
- **Auth helpers**: `lib/auth.ts` (`requireUser(...roles)` is the standard guard)
- **App constants** (name, categories, pricing knobs): `lib/config.ts`
- **Env template**: `.env.example` (documented in README)

---

## Development Workflows

### Commands
```bash
npm run dev              # dev server (http://localhost:3000)
npm run build            # production build (needs prisma generate first: npm run db:generate)
npm run typecheck        # tsc --noEmit - run after any change
npm test                 # unit tests
npm run test:integration # needs Postgres (docker compose up -d db; npx prisma migrate deploy)
npm run db:migrate       # create migration after editing schema.prisma
npm run db:seed          # idempotent demo data (accounts: seller|buyer|admin@mainstreet.test / demo1234)
npm run lint
```

### Architectural rules (follow these)
1. **No business rules in pages or actions.** Pages render; actions parse
   FormData/zod, call `requireUser`, delegate to `lib/services/*`, then
   `revalidatePath` + `redirect`. Services own the rules and are what
   integration tests call.
2. **Every page/action re-checks auth server-side** via `requireUser()` /
   ownership checks. `middleware.ts` is only a fast cookie redirect.
3. **Private documents are never linked directly** - always go through
   `/api/documents/[id]` (access check) → `getSignedDownloadUrl()`.
4. **Money**: whole dollars as `Int` everywhere except `Payment.amountCents`.
5. **Redirect-with-query-flash pattern**: actions report success/errors via
   `?error=` / `?saved=` query params rendered by `components/flash.tsx`.
6. **UI copy is plain language** (8th-grade level, no jargon); explain terms
   with `components/help-tip.tsx`, not hover tooltips. Large type & targets.
7. **Emails are best-effort**: send via `sendEmail()` which never throws.
8. New enums/status flows: keep the lifecycle diagrams in README.md accurate.

### Git Workflow
- Conventional commits (`feat:`, `fix:`, `docs:`, …).
- Never force push or amend others' commits; use `git push -u origin <branch>`
  with retries on network errors (4x, exponential backoff).

---

## AI Assistant Guidelines

1. **Read before writing**; match the existing patterns above.
2. Run `npm run typecheck` and `npm test` after code changes; run the
   integration suite when touching `lib/services/*` or the schema.
3. After editing `prisma/schema.prisma`, create a migration (`npm run
   db:migrate`) and keep `prisma/seed.ts` consistent with it.
4. Use the specialized tools (Read/Edit/Write/Grep/Glob), not shell
   equivalents; use `file_path:line` references when discussing code.
5. Update this file and README.md when conventions or structure change.

---

## Known gaps / future work
Tracked in README "Roadmap": KYC identity verification, e-signature
provider, escrow partner integration, Plaid/QuickBooks financials
verification, PostGIS geo search, Redis-backed rate limiting, messaging
inbox. The in-memory rate limiter is per-instance; the radius filter runs
in process; typed signatures stand in for a full e-sign audit trail.
