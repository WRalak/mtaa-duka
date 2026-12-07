# Deployment architecture · proposal for approval

- **Status:** proposed 2026-12-07 — **nothing in this document is implemented yet**
- **Brief:** "Independent application hosting and deployment" (owner, 2026-12-07)
- **Related:** inspection `2026-12-07-architecture-inspection.md` (Q-1…Q-8 still open), D-13 (no production Supabase
  until the region review), D-17 (sandbox payments only), D-20 (region benchmark)

Paths below use today's names (`apps/customer`, `apps/admin`…). If the restructure (Q-1) is approved they become
`apps/customer-mobile`, `apps/admin-web`…; nothing else in this plan changes.

## 1. Principle

The monorepo organises **code**. It is not a deployment unit. Seven deployables, each with its own build, version,
configuration, pipeline, release and rollback:

| # | Deployable | Source | Artifact | Distributed / hosted by |
|---|---|---|---|---|
| 1 | Customer app (Mtaani) | `apps/customer` | Android AAB / iOS IPA + EAS Update bundles | EAS Build & Submit → Google Play (iOS later) |
| 2 | Shop app (Mtaani Duka) | `apps/shop` | same | same, own EAS project |
| 3 | Rider app (Mtaani Rider) | `apps/rider` | same | same, own EAS project |
| 4 | Admin (Mtaani Ops) | `apps/admin` | Container image (Next.js `standalone`) | Application host, service `mtaani-admin` |
| 5 | API | `apps/api` | Container image (tsup bundle, Node 22) | Application host, service `mtaani-api` |
| 6 | Worker | `apps/worker` | Container image | Application host, background service `mtaani-worker` |
| 7 | Database & managed services | `supabase/` | Migrations, Edge Functions, Auth config | Supabase (separate account/projects) |

The worker is not in the brief's list; it is deployed on its own because it is already a separate process
(Q-2 recommends keeping it). It gets its own workflow, `deploy-worker.yml`.

Shared packages (`packages/*`) are **compiled into** each artifact at build time (tsup `noExternal`, Next.js
`transpilePackages`, Metro). No app depends on another app or on a running shared service, so a shared-package
change rebuilds only the apps that import it, and each can still be released on its own schedule.

## 2. Architecture

```
            Google Play / App Store                      Staff browsers
   ┌────────────┬─────────────┬────────────┐                    │
   │ Mtaani     │ Mtaani Duka │ Mtaani     │                    │ https://admin.mtaani.co.ke
   │ (customer) │ (shop)      │ Rider      │                    ▼
   └─────┬──────┴──────┬──────┴─────┬──────┘        ┌──────────────────────┐
         │ HTTPS /v1 + Socket.IO    │               │ mtaani-admin (Next.js)│  server-side only:
         │ https://api.mtaani.co.ke │               │ server components +   │  API_URL (private network
         ▼                          ▼               │ server actions        │  or public api host)
   ┌─────────────────────────────────────────┐      └─────────┬────────────┘
   │ mtaani-api (Express + Socket.IO)        │◀───────────────┘
   │ /health/live  /health/ready  /v1  /webhooks/daraja/*  ◀── Safaricom Daraja callbacks
   └───────┬───────────────┬─────────────────┘
           │               │ Redis (rate limits, queues, rider GEO)
           │               ▼
           │        ┌──────────────┐   ┌──────────────────────┐
           │        │ managed Redis│◀──│ mtaani-worker (BullMQ)│
           │        └──────────────┘   └──────────┬───────────┘
           ▼                                      ▼
   ┌───────────────────────── Supabase project (per environment) ─────────────────────────┐
   │ Postgres (RLS) · Auth (phone OTP, staff email+TOTP) · Storage · Realtime · Edge Fn send-sms │
   └────────────────────────────────────────────┬──────────────────────────────────────────┘
                                                └──▶ Africa's Talking (SMS)
   Apps & admin talk to Supabase directly only for Auth, Realtime and reads allowed by RLS.
```

All server components of one environment run in **the same region as that environment's Supabase project**
(Frankfurt or Singapore, decided by D-13/D-20), so every API → database call stays in-region.

## 3. Hosting responsibilities

| Concern | Who / what | Notes |
|---|---|---|
| API, worker, admin, Redis | **One application host** — recommended **Render** (Frankfurt and Singapore regions; web services, background workers and managed Redis-compatible Key Value; health-checked zero-downtime deploys; one-click rollback to a previous deploy; per-service environment variables and environment groups) | One vendor for all server compute means one data-processing agreement for the KDPA review (09). Everything ships as a standard container image, so moving to Fly.io, AWS (ECS/App Runner) or Google Cloud Run later only changes the deploy step |
| Admin alternative | Vercel (region-pinned functions, preview deployments) | Adds a second vendor and DPA; not recommended for the pilot |
| Database, Auth, Storage, Realtime, Edge Functions | **Supabase**, managed separately: its own organisation, projects, billing and access list; never deployed by an application pipeline | Only `database-migrations.yml` changes it, see §7.6 |
| Mobile builds, store submission, OTA updates | **EAS** (Expo Application Services): one EAS project per app | Store listings owned by Mtaani's Play Console / Apple Developer organisation (A-9) |
| DNS | Registrar for `mtaani.co.ke` (KENIC-accredited) | CNAMEs to the host; certificates issued and renewed by the host |
| Errors, performance, uptime | **Sentry** (EU region) for API, worker, admin and all three apps; uptime monitor on `/health/ready` | Pending Q-6 approval |
| Logs | Host log stream (structured JSON from pino), retained 30 days; optional drain to a log store later | Phone numbers already masked; secrets redacted |
| Secrets | Host environment variables (server), Supabase function secrets, EAS environment variables (public values only), GitHub Environments (deploy credentials only) | §6 |

## 4. Environments

| | Development | Staging | Production |
|---|---|---|---|
| Purpose | Each developer's machine and CI | Integrated testing, UAT, store internal testing | Live pilot |
| Supabase | Local CLI stack (`supabase start`) or `infra/scripts/test-db.sh`; CI uses service containers | Project `mtaani-staging` — **fake data only** | Project `mtaani-production` — **not created until D-13** |
| API / worker / admin | Local processes | `mtaani-*-staging` services | `mtaani-*-production` services |
| Domains | `localhost` | `api.staging.mtaani.co.ke`, `admin.staging.mtaani.co.ke` | `api.mtaani.co.ke`, `admin.mtaani.co.ke` |
| Mobile | Dev client, profile `development` | EAS profile `staging`, channel `staging`, Play internal track; app name "Mtaani (staging)", separate package id suffix `.staging` so both install side by side | Profile `production`, channel `production`, Play production track (staged rollout) |
| M-Pesa (Daraja) | Sandbox | Sandbox | Sandbox until the D-17 gate; then live credentials, and `payments.mode` changed via maker-checker |
| SMS (Africa's Talking) | Sandbox | Sandbox (test numbers) | Live, approved sender ID |
| Deploy trigger | — | Automatic on merge to `main` (affected apps only) | Manual promotion with approval (§7.3) |

Rules: no production data in staging or development; no credential is shared between environments; staging must
pass before production for every deployable.

## 5. Domains

| Host | Serves | Environment |
|---|---|---|
| `api.mtaani.co.ke` | API, Socket.IO, Daraja callbacks (`/webhooks/daraja/*`) | production |
| `admin.mtaani.co.ke` | Mtaani Ops | production |
| `api.staging.mtaani.co.ke`, `admin.staging.mtaani.co.ke` | the same | staging |
| `mtaani.co.ke`, `www.mtaani.co.ke` | **Reserved** for a future customer website (own app, own pipeline), Terms/Privacy pages (B-18) and Android App Links / iOS Universal Links files | — |
| Supabase | Default `<ref>.supabase.co` per project; a custom domain (e.g. `auth.mtaani.co.ke`) is optional later | per project |

Edge settings: HTTPS only, HSTS, admin keeps its existing security headers plus a Content-Security-Policy.
The admin calls the API **from the server only**, so the API's `CORS_ORIGINS` stays empty in staging and production
(mobile apps send no Origin). Optional later: restrict `admin.*` to office IPs or put it behind an access proxy.

## 6. Configuration and secrets

### 6.1 Per-application variables

| App | Variable | Visibility | Notes |
|---|---|---|---|
| customer, shop, rider | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `APP_ENV`, `EXPO_PUBLIC_TERMS_URL`, `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_SENTRY_DSN` | **Public** (bundled) | Set per EAS profile in EAS environment variables; never a secret |
| admin (server) | `API_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SENTRY_DSN`, `APP_ENV` | Server only | See 6.2 on `NEXT_PUBLIC_*` |
| api | `DATABASE_URL`, `REDIS_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWKS_URL`, `SUPABASE_JWT_ISSUER`, `ADMIN_URL`, `CORS_ORIGINS`, `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID`, `MPESA_ENV`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE`, `MPESA_B2C_SHORTCODE`, `MPESA_B2C_INITIATOR_NAME`, `MPESA_B2C_SECURITY_CREDENTIAL`, `MPESA_CALLBACK_BASE_URL`, `GOOGLE_MAPS_API_KEY`, `SENTRY_DSN`, `LOG_LEVEL`, `APP_ENV` | Server only | M-Pesa and Maps variables are added with their slices; validated by the existing Zod env schema at boot |
| worker | `DATABASE_URL`, `REDIS_URL`, `SENTRY_DSN`, `LOG_LEVEL`, `APP_ENV` | Server only | Gets nothing it doesn't use (no service-role key, no M-Pesa keys while no job moves money) |
| Supabase Edge Function `send-sms` | `SEND_SMS_HOOK_SECRET`, `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID` | Supabase function secrets | Set with `supabase secrets set` per project |

Names: the brief's `SMS_API_KEY` is kept as the provider-specific `AT_API_KEY` (already in code), so a second SMS
provider can be added without renaming. Every app keeps a committed `*.env.example` and a schema that fails fast on
missing or malformed values.

### 6.2 Deviation from the brief: no `NEXT_PUBLIC_API_URL`

The admin never calls the API from the browser; server components and server actions call it with `API_URL`. Keeping
it server-only means the API address is not in browser code, and the admin image can be **built once and promoted**
from staging to production. For the same reason the admin's Supabase URL and anon key will be read at runtime on the
server and handed to the browser client, instead of being inlined with `NEXT_PUBLIC_*` at build time. If you prefer
`NEXT_PUBLIC_API_URL`, the admin must be rebuilt per environment.

### 6.3 Where secrets live, and guardrails

- Secrets are entered only in: the host's per-service environment (server apps), Supabase function secrets, and
  GitHub **Environments** `staging` and `production`, which hold **deploy credentials only** (host API key, Supabase
  access token and database password for migrations, `EXPO_TOKEN`). Production environment secrets are readable only by
  jobs that passed the production approval.
- CI guardrails added with the workflows:
  1. **Bundle scan** — after `next build` and `expo export`, fail if output contains any server-only variable name
     (`SERVICE_ROLE`, `MPESA_`, `AT_API_KEY`, `DATABASE_URL`…) or a JWT whose role claim is `service_role`.
  2. **Import boundary** — lint rule: mobile apps and admin client components may not import `apps/api/**`,
     `supabase-admin`, `pg`, or `server-only` modules.
  3. Admin server modules keep `import 'server-only'`.
- Rotation runbook per secret (owner, where set, how to rotate without downtime) goes in `ENVIRONMENT_VARIABLES.md`.

## 7. CI/CD

### 7.1 Workflows

| Workflow | Triggers (paths) | Staging | Production |
|---|---|---|---|
| `ci.yml` (existing, narrowed) | every PR | Lint, typecheck and tests **of affected workspaces only** (`turbo run … --filter=...[origin/main]`); OpenAPI drift; migration check; bundle scan | — |
| `deploy-api.yml` | `apps/api/**` + the packages it imports + lockfile | On merge to `main`: build image `ghcr.io/<org>/mtaani-api:<sha>`, deploy to staging, wait for `/health/ready` and a smoke test | `workflow_dispatch` or tag `api@x.y.z`: deploy the **same image digest** that passed staging; approval required |
| `deploy-worker.yml` | `apps/worker/**` + packages + lockfile | same pattern | same |
| `deploy-admin.yml` | `apps/admin/**` + packages + lockfile | Build image, deploy, check `/api/health`, Playwright smoke (sign-in page renders) | Tag `admin@x.y.z`, same image, approval |
| `build-customer-mobile.yml` | `apps/customer/**` + packages + lockfile | `eas build --profile staging` → Play internal track; or `eas update --channel staging` when only JS changed (fingerprint unchanged) | Tag `customer@x.y.z`: `eas build --profile production` + `eas submit` (staged rollout), or `eas update --channel production` for JS-only fixes; approval |
| `build-shop-mobile.yml` | `apps/shop/**` + … | same | same |
| `build-rider-mobile.yml` | `apps/rider/**` + … | same | same |
| `database-migrations.yml` | `supabase/**` | On merge: apply migrations, push Edge Functions and Auth config to staging | Manual, approval, backup check, then apply (§7.6) |

### 7.2 Path filters that cannot drift

Each workflow's `paths:` lists its app, the workspace packages it depends on, `pnpm-lock.yaml` and the workflow
file itself. A test (`scripts/check-workflow-paths`) reads the pnpm dependency graph and fails CI if a workflow
misses a package its app imports, so a new dependency can't silently skip a deploy. Inside the job, `turbo
--filter=<app>...` builds only that app and its dependencies. Result: a customer-app change runs only
`build-customer-mobile.yml` (plus PR checks); a change to `packages/utils` triggers every app that imports it — each
still deploys to staging only and goes to production only when promoted.

### 7.3 Promotion and approvals

- `main` is always deployable to staging; production is a **promotion** of an artifact that ran in staging.
- GitHub Environment `production`: required reviewers, **"prevent self-review"** on (the person who triggers
  cannot approve — maker-checker, D-6), deployment branch rule `main` / release tags only.
- Concurrency group per deployable and environment, so two deploys of the same app never overlap; different apps
  never block each other.

### 7.4 Versioning

- Each deployable has its own version in its `package.json` and its own `CHANGELOG` section; releases are tagged
  `<app>@<semver>` (`api@1.3.0`, `customer@1.0.4`).
- Every artifact reports its version and git SHA: API `/health/live` and the `X-Mtaani-Version` response header,
  admin footer, mobile "About" row, Sentry release.
- Mobile: marketing version = `package.json` version; build numbers managed remotely by EAS (`appVersionSource:
  remote`, already set). OTA updates use `runtimeVersion: { policy: 'fingerprint' }`, so an update can only reach
  binaries whose native code matches.

### 7.5 API compatibility with older apps

- All client traffic is under `/v1`. Within a version only **additive** changes: new endpoints, new optional fields,
  new enum values that old clients can ignore. CI compares the OpenAPI contract with the last production release
  (`oasdiff breaking`) and fails on a breaking change.
- A breaking change ships as `/v2` alongside `/v1`; `/v1` stays until every supported app version has moved off it.
  Deprecated endpoints send `Deprecation` and `Sunset` headers.
- Every mobile request sends `X-Client: customer/1.2.0 (34) android`. The API keeps
  `clients.min_supported.{customer,shop,rider}` and `clients.latest.{…}` in `config_values` (changed via maker-checker)
  and answers `426 UPGRADE_REQUIRED` below the minimum. **This needs designed screens** ("Update required" /
  "Update available") in the three apps before it is switched on (D-19); proposed IDs CP-17, SP-10, RP-12.
- Daraja callbacks are versionless and tolerant of unknown fields.

### 7.6 Database migrations

- Forward-only in staging and production. `migrations/down/` stays a development aid only.
- **Expand → migrate → contract**: a release only *adds* (tables, nullable columns, new functions); code that stops
  using the old shape is released; the drop happens in a later migration once no deployed API or worker version uses
  it. So the API and worker can always roll back one version without a database rollback.
- CI for every PR touching `supabase/**`: apply all migrations to an empty database; apply the new ones on top of the
  last released schema; run the database tests and RLS tests; flag destructive statements (`drop`, `rename`,
  `alter … type`, `not null` without default) unless the file is marked as a contract step and reviewed.
- Production run: approval → confirm a fresh backup / point-in-time-recovery window exists → `supabase db push`
  with a statement timeout and lock timeout → run post-migration checks (RLS on every table, audit chain verifier) →
  record the migration version in the release notes.
- Migrations run **before** the API/worker deploy that needs them, never from the API at start-up.
- Edge Functions (`send-sms`) and Auth configuration (`config.toml`) are pushed by the same workflow, per project.

### 7.7 Health checks

- API: `/health/live` (process up) for the host's liveness check; `/health/ready` (database, Redis) for readiness and
  zero-downtime deploys — a new instance takes traffic only when ready, otherwise the deploy is rolled back.
- Worker: heartbeat key in Redis every 30 s plus a Sentry cron monitor on the escalation job.
- Admin: `/api/health` (server up, API reachable).
- Uptime checks on the public `api` and `admin` hosts every minute, alerting the on-call channel.

## 8. Rollback

| Deployable | Rollback | Time |
|---|---|---|
| API, worker, admin | Redeploy the previous image digest (host "rollback" or `workflow_dispatch` with the previous tag). Safe because migrations are expand-only for at least one release | minutes |
| Mobile JS-only release | `eas update:republish` the previous update to the channel (or roll back to the embedded bundle) | minutes |
| Mobile native release | Halt the Play staged rollout; ship a fixed build. A store binary cannot be withdrawn from devices that installed it — hence staged rollouts (5% → 20% → 50% → 100%) and `min_supported` as a last resort | hours |
| Database | Prefer a forward fix migration. Point-in-time recovery only for data loss/corruption, as a declared incident (it rewinds every app) | incident |
| Config (`config_values`) | Publish the previous version via maker-checker | minutes |

Each procedure goes in `DEPLOYMENT_GUIDE.md` with the exact commands and who may run them.

## 9. Logging and monitoring

- Structured JSON logs with request ID, service, version and environment (pino today); host log retention 30 days.
- Sentry per deployable and environment: errors, performance traces (sampled), releases tied to git SHA and source
  maps uploaded during build (never served publicly).
- Alerts: API 5xx rate, `/health/ready` failing, worker heartbeat missing, queue depth, failed migrations, payment
  callback failures (slice D), float thresholds (D-18, already a domain rule).
- No personal data in error reports: Sentry `beforeSend` scrubs phone numbers, tokens and request bodies.

## 10. Decisions needed

| # | Question | Recommendation |
|---|---|---|
| H-1 | Application host for API, worker, admin and Redis | Render, one region matching Supabase; alternatives Fly.io / AWS / Cloud Run |
| H-2 | Admin with the same host, or Vercel? | Same host (one DPA, build-once promotion) |
| H-3 | Keep admin → API server-side only (no `NEXT_PUBLIC_API_URL`) | Yes (§6.2) |
| H-4 | Deploy the worker separately (`deploy-worker.yml`) | Yes |
| H-5 | Staging domains `*.staging.mtaani.co.ke`; is `mtaani.co.ke` registered and who controls DNS? | Needed before staging (new item A-10) |
| H-6 | Sentry as error tracking and uptime (was Q-6) | Yes, EU region, with PII scrubbing |
| H-7 | Production approvers for the GitHub `production` environment (at least two people) | Same people as A-7 where possible |
| H-8 | Minimum-supported-version gate (426) and its three screens to be designed | Yes; design before Slice C ships to stores |
| H-9 | iOS in the pilot, or Android only? | Android first; iOS profiles kept ready |
| H-10 | Staging Supabase project now (fake data only), before the production region decision? | Yes, in the region the benchmark favours; it can be recreated |

## 11. What will be built once approved

1. Dockerfiles for API, worker and admin (`infrastructure/docker/` or `infra/docker/`), admin `output: 'standalone'`
   and runtime Supabase config, `/api/health`.
2. EAS profiles `development` / `staging` / `production` with channels, `runtimeVersion` fingerprint policy and
   `.staging` package ids, for each app.
3. The eight workflows, the path-check script, bundle scan and import-boundary lint rule; `ci.yml` narrowed to
   affected workspaces.
4. Version reporting (`X-Mtaani-Version`, `/health/live`), `X-Client` parsing and the `426` gate behind config
   (switched off until its screens are approved).
5. Docs: `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_VARIABLES.md`, rollback runbooks, updates to the architecture docs and a
   new ADR.

Nothing will be deployed to a real host, and no Supabase project created, until the accounts exist (A-6, A-9, A-10)
and you give the go-ahead.
