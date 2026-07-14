# MainStreet Handoff

**The simple, safe way for longtime owners to hand their business to its next owner.**

MainStreet Handoff is a mobile-first marketplace that helps older small-business
owners (HVAC companies, laundromats, restaurants, salons, auto shops…) sell
directly to individual buyers - no brokers, no 10% commission. It is built
"trust-first" for the Silver Tsunami market: verified listings, plain-language
NDAs and Letters of Intent signed online, a step-by-step deal room, and
first-class **seller financing** tools.

Built with Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma ·
PostgreSQL · NextAuth · Stripe · pdf-lib.

---

## Quick start

### Option A - Docker (one command)

```bash
cp .env.example .env          # defaults work for docker
docker compose up --build
```

This starts PostgreSQL, applies migrations, seeds realistic demo data, and
serves the app at http://localhost:3000.

### Option B - local Node + Dockerized database

```bash
cp .env.example .env
# set NEXTAUTH_SECRET, e.g.: openssl rand -base64 32

npm install
docker compose up -d db        # or point DATABASE_URL at any Postgres 14+
npx prisma migrate deploy      # apply migrations
npx prisma db seed             # load demo data (idempotent)
npm run dev                    # http://localhost:3000
```

### Demo accounts (after seeding)

| Email | Password | Role |
| --- | --- | --- |
| `seller@mainstreet.test` | `demo1234` | Seller (has live listings, an unfinished draft, and an offer waiting) |
| `buyer@mainstreet.test` | `demo1234` | Buyer (signed NDAs, a sent LOI, saved search) |
| `admin@mainstreet.test` | `demo1234` | Admin (moderation dashboard) |

In dev, **emails are printed to the server console** (magic links included)
and **billing runs in mock mode** unless Stripe keys are set.

### Commands

```bash
npm run dev                # dev server
npm run build && npm start # production build
npm run typecheck          # tsc --noEmit
npm test                   # unit tests (finance, CSV, PDFs, redaction)
npm run test:integration   # end-to-end flow tests (needs the database)
npm run db:migrate         # create a migration after schema changes
npm run db:seed            # (re)seed demo data - safe to re-run
npm run db:studio          # browse the database
npm run notify             # send draft reminders + saved-search alerts (cron this)
npm run lint               # eslint
```

---

## Environment variables

Copy `.env.example` and fill in as needed. Everything has a dev-safe default
except `DATABASE_URL` and `NEXTAUTH_SECRET`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_URL` / `APP_URL` | Base URL used by auth, emails, Stripe redirects |
| `NEXTAUTH_SECRET` | Session/JWT signing secret (`openssl rand -base64 32`) |
| `EMAIL_PROVIDER` | `console` (default) \| `smtp` \| `resend` |
| `SMTP_URL` / `RESEND_API_KEY` | Credentials for the chosen email provider |
| `EMAIL_FROM`, `ADMIN_EMAIL` | Sender identity; where concierge/moderation mail goes |
| `STORAGE_DRIVER` | `local` (default, files in `.uploads/`) \| `s3` |
| `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT` | Any S3-compatible bucket (AWS, R2, MinIO). Endpoint only for non-AWS |
| `FILE_SIGNING_SECRET` | Signs local-storage download URLs (falls back to `NEXTAUTH_SECRET`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe test keys; empty = instant mock upgrades |
| `VERIFIED_UPGRADE_PRICE_CENTS` | Price of the Verified listing upgrade (default $149) |
| `SUCCESS_FEE_PERCENT` | Optional success-fee placeholder recorded at closing (default 0 = off) |
| `MODERATION_MODE` | `post` (publish instantly) \| `pre` (admin approves first) |

### Wiring real providers

- **Storage (S3)**: set `STORAGE_DRIVER=s3` + the `S3_*` vars. Documents are
  uploaded server-side and served only through short-lived signed URLs after
  an access check (owner, admin, or NDA-signed buyer). The `local` driver
  mirrors the same signed-URL semantics with an HMAC token.
- **Email**: implement/point `EMAIL_PROVIDER` at `smtp` (any relay) or
  `resend`. All product email flows go through one interface in
  `lib/email/index.ts` - add a provider there once, used everywhere.
- **Stripe**: add test keys, then register a webhook for
  `checkout.session.completed` (and `checkout.session.expired`) pointing at
  `POST /api/stripe/webhook`. With `stripe listen --forward-to
  localhost:3000/api/stripe/webhook` you can test the full upgrade loop.
- **E-signature**: NDAs/LOIs use typed click-to-sign (valid under E-SIGN) and
  store generated PDFs. Swapping in DocuSign/Dropbox Sign later only touches
  `lib/pdf/*` and the sign actions.

---

## What's implemented (MVP scope)

- **Auth & roles** - NextAuth with email+password *and* passwordless magic
  links; `SELLER` / `BUYER` / `ADMIN` roles; buyers can add selling to their
  account at any time.
- **Seller onboarding wizard** - 6 plain-language steps (basics → financials →
  deal terms → document upload → verification checklist → review/publish) with
  save-and-resume (`draftStep`) and email reminders for stalled drafts.
- **Buyer discovery** - search + filters (keyword, category, state, price,
  cash flow, seller financing, days on market, radius via browser
  geolocation + haversine), Verified-tier priority placement, saved searches
  with email alerts (`npm run notify`).
- **NDA & data room** - "Request access" → plain-language click-to-sign NDA →
  server-generated signed PDF stored privately → data room with exact
  address, full financials, documents behind signed URLs, and a contact-the-
  seller form.
- **LOI & deal room** - LOI builder (price, structure, down payment,
  financing terms, contingencies, timeline), send / counter / decline / sign
  by both parties, final PDF generation, automatic deal room with due
  diligence → escrow → handover checklists, stage gating, shared notes, and
  milestone emails.
- **Seller financing tools** - amortization calculator (standalone page,
  prefilled from listings), payment schedule with CSV export, plain-language
  structuring tips, monthly-payment previews on listings and LOIs.
- **Admin & trust/safety** - moderation dashboard (approve/hide/verify
  listings, verify documents, severity-tagged notes where `BLOCK` auto-hides,
  role management, concierge inbox), audit log of admin actions, reports
  (listings by category, avg publish→NDA and publish→LOI times).
- **Monetization** - Free vs. Verified listing tiers, Stripe Checkout for the
  upgrade (mock mode without keys), webhook fulfillment, configurable
  success-fee placeholder recorded when a deal closes.
- **Older-user UX** - 17-18px base type, high-contrast WCAG-friendly palette,
  3px focus rings, native form controls, click-to-open plain-language help
  (no hover tooltips), one-question-per-block forms, save-anywhere wizard,
  "Talk to a person" concierge form on every page footer.
- **Security basics** - server-side auth/role checks on every page & action
  (middleware is only a fast redirect layer), private storage with expiring
  signed URLs, PII redaction (emails/phones/URLs/street addresses) on public
  listing text, exact address hidden until NDA, in-memory rate limiting
  (swap for Redis in multi-instance deploys), admin audit logging, security
  headers.

## Architecture

```
app/                      Next.js App Router pages + API routes
  listings/               public search & detail (PII-redacted)
  ndas/[id]/sign          click-to-sign NDA
  data-room/[listingId]   post-NDA private details & documents
  loi/[id]                offer negotiation (send/counter/sign/decline)
  deals/[id]              deal room: checklists, stages, notes
  sell/…                  seller wizard & listing management
  admin/…                 moderation, users, reports
  api/                    NextAuth, Stripe webhook, gated file downloads
actions/                  "use server" glue: parse form → auth → service → redirect
lib/
  services/               core business logic (listings, ndas, lois, deals)
  pdf/                    pdf-lib builder + NDA/LOI templates
  email/                  provider-agnostic mailer + all templates
  storage/                local/S3 drivers with signed download URLs
  finance.ts csv.ts …     pure, unit-tested helpers
prisma/                   schema, migrations, idempotent seed
scripts/notify.ts         reminders + saved-search alerts (cron)
tests/                    vitest unit + DB-gated integration suites
```

Layering rule: **pages/actions never contain business rules** - they parse
input, check auth, call `lib/services/*`, and redirect. Services are plain
async functions against Prisma, which is what the integration tests exercise
directly.

### Data model

```mermaid
erDiagram
    User ||--o| SellerProfile : has
    User ||--o| BuyerProfile : has
    User ||--o{ Listing : sells
    User ||--o{ NDA : "requests as buyer"
    User ||--o{ LOI : "buyer/seller"
    User ||--o{ Payment : makes
    User ||--o{ SavedSearch : saves
    User ||--o{ AuditLog : "acts (admin)"
    Listing ||--o{ ListingDocument : contains
    Listing ||--o{ NDA : gates
    Listing ||--o{ LOI : receives
    Listing ||--o{ DealRoom : hosts
    Listing ||--o{ AdminNote : moderated-by
    LOI ||--o| DealRoom : opens
    User ||--o{ ConciergeRequest : asks
```

Key constraints: `NDA` and `LOI` are unique per `(listingId, buyerId)`;
`DealRoom` is unique per LOI; money is stored as whole dollars (`Int`) except
`Payment.amountCents`; listing search hits indexes on `status`, `category`,
`(city,state)` and `(status,tier,publishedAt)`.

### Lifecycles

```
Listing: DRAFT → (PENDING) → ACTIVE ↔ HIDDEN → UNDER_CONTRACT → SOLD
NDA:     REQUESTED → SIGNED | DECLINED
LOI:     DRAFT → SENT ↔ COUNTER → SIGNED | DECLINED
Deal:    OPEN → DUE_DILIGENCE → ESCROW → HANDOVER → CLOSED
```

---

## Testing

```bash
npm test                  # unit: amortization math, CSV export, NDA/LOI PDFs, PII redaction
npm run test:integration  # integration: publish gate → NDA idempotency & PDF →
                          # LOI dual-sign → deal room stage gating & access control
```

Integration tests connect to `DATABASE_URL` and **skip themselves with a
warning when the database is unreachable**, so CI without Postgres stays
green. Run them locally with `docker compose up -d db && npx prisma migrate
deploy && npm run test:integration`.

---

## Assumptions & notable decisions

- **Typed e-signatures** (name + checkbox + stored PDF + timestamp) are used
  for NDA/LOI - legally workable for an MVP under E-SIGN, with a dedicated
  e-signature provider on the roadmap for audit trails.
- **pdf-lib** over `pdfkit`/`@react-pdf/renderer`: zero native deps and no
  font-file bundling issues in Next.js server actions.
- **Radius search** happens in process over the (indexed, filtered) result
  set with browser geolocation as the origin - fine at MVP scale; swap to
  PostGIS + a real geocoder as volume grows.
- **Rate limiting** is in-memory per instance; use Redis/Upstash when running
  more than one replica.
- **Moderation defaults to post-publish** (`MODERATION_MODE=post`) so demos
  aren't blocked on an admin; flip to `pre` for launch.
- **The listing "name" is a headline**, deliberately excluding the business
  name; combined with PII redaction and NDA-gated addresses this keeps
  employees/customers from discovering a sale.

## Roadmap (suggested next steps)

1. **Identity & ownership verification (KYC)** - Stripe Identity or Persona at
   listing publish; verify EIN/Secretary-of-State records for the ownership
   claim. Replaces the self-attested checklist.
2. **E-signature provider** - DocuSign / Dropbox Sign for NDAs, LOIs, and
   eventually purchase agreements (full audit trail, countersigning).
3. **Escrow partner** - integrate Escrow.com or a closing-attorney network for
   the deposit and closing steps; automate the success fee at disbursement.
4. **Financials ingestion** - parse uploaded P&Ls / connect QuickBooks or
   bank accounts (Plaid) to auto-verify revenue and generate normalized SDE.
5. **Buyer prequalification** - proof-of-funds upload + lender partners
   (SBA 7(a) referrals) to earn the `prequalified` badge that sellers filter by.
6. **Messaging inbox** - in-app threads (currently relayed by email) with
   admin-visible abuse reporting.
7. **Valuation helper** - comps by category/region from closed deals; nudge
   realistic pricing at wizard step 3.
8. **Geo search at scale** - PostGIS + address geocoding; commute-time filters.
9. **Notifications** - queue (BullMQ) for reminder/alert jobs instead of cron
   script; SMS via Twilio for older sellers who prefer texts.
10. **Observability & hardening** - Sentry, structured logs, Redis rate
    limits, CSRF review of remaining GET-with-side-effect paths, backups.

---

*MainStreet Handoff is a marketplace, not a broker, law firm, or lender.
Template documents are provided for convenience and are not legal advice.*
