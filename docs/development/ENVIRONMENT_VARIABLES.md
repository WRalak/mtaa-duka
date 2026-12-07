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
