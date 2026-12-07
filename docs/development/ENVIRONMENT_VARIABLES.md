# Environment variables

Each application has its **own** configuration; there is no shared `.env`. Templates are the `.env.example` file in
each of `customer/`, `shop/`, `rider/`, `admin/` and `backend/`. Real staging and production values live only in the secret store named below, separately per environment.
The API and worker validate their configuration at start-up and refuse to start when it is wrong.

**Secret** = must never appear in a mobile app, browser bundle, log or this repository. **Public** = bundled into a
client by design (safe to expose).

## Backend API — `backend/` (Render env group `mtaani-backend-api-<env>`)

| Variable | Secret | Required | Purpose |
|---|---|---|---|
| `APP_ENV` | | yes | `development` / `staging` / `production` |
| `APP_VERSION`, `GIT_SHA` | | set by the image | Release reported in headers, health checks and Sentry |
| `NODE_ENV`, `PORT`, `LOG_LEVEL` | | defaults | Runtime |
| `DATABASE_URL` | **yes** | yes | Postgres connection (Supabase pooler) |
| `REDIS_URL` | **yes** | production | Rate limits, queues, realtime adapter (Render Key Value) |
| `SUPABASE_JWT_SECRET` or `SUPABASE_JWKS_URL` (+ `SUPABASE_JWT_ISSUER`) | secret: **yes** | one of them | Access-token verification |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | key: **yes** | for staff invites and Storage | Server-only Supabase admin access |
| `ADMIN_URL` | | yes outside dev | Links in staff invite and reset emails |
| `CORS_ORIGINS` | | | Browser origins; empty in staging/production (the admin calls the API from its server) |
| `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID` | key: **yes** | for SMS from the API | Africa's Talking (D-9) |
| `MPESA_ENV`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE`, `MPESA_B2C_SHORTCODE`, `MPESA_B2C_INITIATOR_NAME`, `MPESA_B2C_SECURITY_CREDENTIAL`, `MPESA_CALLBACK_BASE_URL` | keys: **yes** | Slice D | Daraja. `MPESA_ENV=sandbox` until the D-17 gate; the database setting `payments.mode` decides in any case. Callback base must be https in production |
| `GOOGLE_MAPS_API_KEY` | **yes** | Slice C | Server key, restricted to the API |
| `SENTRY_DSN`, `SENTRY_TRACES_SAMPLE_RATE` | | optional | Error tracking (EU) |
| `API_DOCS_ENABLED` | | optional | Swagger UI; default on outside production |
| `LEGAL_ENTITY_NAME` | | until confirmed: empty | Registered legal entity named in Terms and Privacy (B-18). **Not confirmed (X-2): leave empty**; the documents then show "pending confirmation" |
| `SUPPORT_CONTACT`, `DATA_PROTECTION_CONTACT` | | optional | Contacts shown in the legal documents; empty shows "pending confirmation" |
| `SCHEDULER_INTERVAL_MINUTES` | | default 10 | API scheduler for account deletions after the grace period and waitlist SMS; `0` turns it off (run it on one instance only if you scale out — jobs use `skip locked`, so two are safe but wasteful) |

### Contribution-margin rates

Decision M-1a. The owner supplies these per environment (development, staging and production each have their own
Render env group, so each can hold different or no rates). They are **server-only**: read and validated by
`backend/src/config/env.ts` (parsing in `backend/src/modules/reporting/rates.ts`), never put in a mobile, admin or
browser bundle, never returned by the API, and never logged. A malformed value stops the API at start-up with an error
naming the variable, not its value. At start-up the API logs only the **names** of rates that are not set.

| Variable | Required | Purpose | Format |
|---|---|---|---|
| `CM_MPESA_COLLECTION_FEES` | for complete margins | Charge Mtaani bears on a customer M-Pesa payment (STK push / C2B) | tiered table |
| `CM_MPESA_PAYOUT_FEES` | for complete margins | Charge Mtaani bears on each B2C transfer: shop and rider payouts, refunds. Shared across the orders in a payout in proportion to each order's share | tiered table |
| `CM_SMS_UNIT_COST` | for complete margins | Cost of one SMS | KSh, e.g. `0.80` |
| `CM_OTHER_PROVIDER_FEES_PER_ORDER` | no | Other per-order provider costs (e.g. maps). Blank = none declared, and the report says so | `label=KSh,label=KSh` |
| `CM_RATES_SOURCE` | yes, once any rate is set | Where the rates came from: tariff, contract or invoice reference and date | text |
| `CM_RATES_EFFECTIVE_FROM` | yes, once any rate is set | First date (EAT) the rates apply to. Orders completed earlier are reported as incomplete for estimated lines | `YYYY-MM-DD` |
| `CM_RATES_STATUS` | no | `provisional` (default) until checked against actual charges or invoices; then `verified` | `provisional` / `verified` |

**Tiered table:** comma-separated bands `<up to KSh>=<fee>`, limits increasing, the last band `*` (no upper limit).
A fee is a fixed amount in KSh (`7` or `7.50`) or a percentage of the transaction (`0.55%`, up to 4 decimals). The
example `100=0,1000=10.50,*=0.5%` shows the shape only — it is **not** a real tariff.

**Rules (M-1a):**
- Actual charges on a transaction record, and SMS invoice amounts, always win over these rates.
- A figure that used a rate is labelled *estimated*, and the rate status is reported with it.
- A blank rate is never zero. Every margin that needs it is `complete: false`, with the missing variable named.
- Rates are decimal-exact: parsed from text into integer cents or parts per million, with half-up integer rounding.
- Changing a rate means a new deploy of that environment with new `CM_RATES_SOURCE` and `CM_RATES_EFFECTIVE_FROM`.
  For history, keep the previous values in the change record. The reporting job (Slice I) will store the rate
  version used with each figure.

## Backend worker — `backend/` (same image, Render env group `mtaani-backend-worker-<env>`)

`APP_ENV`, `APP_VERSION`, `GIT_SHA`, `DATABASE_URL` (secret), `REDIS_URL` (secret), `LOG_LEVEL`, `SENTRY_DSN`, validated
by `backend/src/config/worker-env.ts`. Deliberately no service-role key and no payment credentials: the worker service
gets its own smaller env group even though it runs the API's image. Locally both read `backend/.env`.

## Admin — `admin/` (Render env group `mtaani-admin-<env>`)

All read **on the server at runtime**; the browser receives only the Supabase URL and anon key through the page.
There are no `NEXT_PUBLIC_*` variables (lint rule), so one image serves staging and production.

| Variable | Secret | Purpose |
|---|---|---|
| `APP_ENV` | | Environment label |
| `API_URL` | | Server-to-server API address |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | public | Staff sign-in (the anon key is public by design; RLS protects data) |
| `SENTRY_DSN` | | Server error tracking |
| `APP_VERSION`, `GIT_SHA` | | Set by the image |

## Mobile apps — `customer/`, `shop/`, `rider/` (EAS environments `preview` = staging, `production`)

Everything prefixed `EXPO_PUBLIC_` is compiled into the app and readable by anyone: **public values only** (lint
rule and bundle scan enforce it).

| Variable | Kind | Purpose |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | public | API base URL of the environment |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | public | Phone sign-in |
| `EXPO_PUBLIC_SHOP_APP_URL` | public | Customer app only: store link for "Own a shop here?" on C06; empty hides that card |
| `APP_ENV` | build-time | App name suffix and package id (`.staging`, `.dev`), channel |
| `EAS_PROJECT_ID`, `EXPO_OWNER` | build-time | EAS project and OTA update URL |

## Supabase Edge Function `send-sms` (`supabase secrets set`, per project)

`AT_USERNAME`, `AT_API_KEY` (secret), `AT_SENDER_ID`, `SEND_SMS_HOOK_SECRET` (secret; also referenced by
`config.toml` for the Auth SMS hook).

## CI/CD (GitHub)

| Name | Kind | Scope | Purpose |
|---|---|---|---|
| `RENDER_API_KEY` | secret | environments `staging`, `production` | Deploy images |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | secret | environments | Migrations, function, auth config |
| `EXPO_TOKEN` | secret | environments | EAS build, submit, update |
| `CLIENT_SCAN_SECRET_VALUES` | secret | repository (optional) | Real server secret values the bundle scan must not find |
| `RENDER_SERVICE_{API,WORKER,ADMIN}_{STAGING,PRODUCTION}` | variable | repository | Render service ids |
| `API_BASE_URL`, `ADMIN_BASE_URL`, `SUPABASE_PROJECT_REF` | variable | environments | Health checks, smoke tests, Supabase link |
| `EXPO_OWNER`, `EAS_PROJECT_ID_{CUSTOMER,SHOP,RIDER}` | variable | repository | EAS projects |

## Local tests

`TEST_DATABASE_URL`, `TEST_REDIS_URL` (root `.env.example`; `pnpm db:test:start` provides both).
