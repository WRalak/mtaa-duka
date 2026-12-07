# Project structure

A pnpm workspaces + Turborepo monorepo for **code organisation, not one deployment**. The five applications sit at the
top level, and each is built, configured, versioned and deployed on its own
([DEPLOYMENT_GUIDE.md](../operations/DEPLOYMENT_GUIDE.md)). Shared code lives in `shared/`; an application never
imports another application (lint rule). Layout: ADR 0004 (five top-level applications), which supersedes the folder
names of ADR 0002.

```
customer/            Mtaani — customer app (Expo, ke.mtaani.customer)              @mtaani/customer
shop/                Mtaani Duka — shop app (Expo, ke.mtaani.duka)                 @mtaani/shop
rider/               Mtaani Rider — rider app (Expo, ke.mtaani.rider)              @mtaani/rider
admin/               Mtaani Ops — staff dashboard (Next.js)                        @mtaani/admin
backend/             Express API + background worker — the only writer of business state   @mtaani/backend
supabase/            config.toml, migrations (+ down), seed (dev only), functions (Edge), config templates, schema copies
shared/
  types/             Enum lists and shared types (order states, roles, error codes…)
  validation/        Zod schemas: API requests/responses, OpenAPI source
  api-client/        Typed client generated from the backend's OpenAPI document
  auth/              Mobile phone sign-in (provider, screens, secure session, wrong-code lock)
  permissions/       Staff permissions, maker-checker roles, admin page rules, A15 matrix
  utils/             Money (integer KSh), Kenyan phones, dates (EAT), versions          @mtaani/utils
  constants/         API prefix, header names, environments, app identities, currency, time zone
  design-system/     tokens · Tailwind preset · native components · central fonts
  supabase-client/   Typed Supabase client, test helpers, drift tests                  @mtaani/supabase-client
  config/            tsconfig, ESLint (with deployment boundaries), Prettier, Expo app config, Jest preset
docs/                product · architecture · database · api · security · payments · fraud · operations · decisions · development
docs/design/         Approved designs (source of truth for appearance)
infrastructure/
  docker/            backend and admin Dockerfiles, docker-compose for local Postgres + Redis
  deployment/        Render Blueprint (one per environment)
  monitoring/        What reports where; alert list
scripts/             setup-env · db-reset-local · test-db.sh · region-benchmark · ci/ (bundle scan, workflow paths, migration rules, deploy helpers)
.github/             workflows (deploy-{customer,shop,rider,admin,backend,database}.yml + ci.yml), actions/setup
```

| Application | Deploys as | Workflow | Release tag |
|---|---|---|---|
| `customer/`, `shop/`, `rider/` | EAS build / OTA update → Google Play | `deploy-<app>.yml` | `<app>@x.y.z` |
| `admin/` | Container (Next.js standalone) on Render, `admin.mtaani.co.ke` | `deploy-admin.yml` | `admin@x.y.z` |
| `backend/` | One container image, two Render services: API (`node dist/server.js`, `api.mtaani.co.ke`) and worker (`node dist/worker.js`) | `deploy-backend.yml` | `backend@x.y.z` |
| `supabase/` | Migrations, Edge Functions and auth config, by approved dispatch | `deploy-database.yml` | — |

## Inside an app

**Mobile** (`customer/`, `shop/`, `rider/`): `app/` holds Expo Router routes (`(auth)`, `(tabs)`, flow folders); `src/` holds
`components`, `features`, `hooks`, `services`, `stores`, `navigation`, `theme`, `constants`, `utils`, `types` as they
gain content (Git keeps no empty folders); `tests/` holds Jest tests and `tests/e2e` Maestro flows. `app.config.ts`
keeps the production identity and adds the environment through `@mtaani/config/expo-app-config`; `eas.json` defines the
development, staging and production builds.

**Admin** (`admin`): `app/` routes by domain (`(auth)`, `(dashboard)/approvals`, `audit`, `staff`, …,
`api/health`); `src/{components,features,services,hooks,stores,permissions,schemas,types,utils}` as they gain content; `proxy.ts`
(CSP, session, release header); `instrumentation.ts` (Sentry); `tests/` (Vitest) and `e2e/` (Playwright).

**Backend** (`backend/src`): two entry points, `server.ts` (HTTP API) and `worker.ts` (BullMQ jobs).

| Folder | Holds |
|---|---|
| `config/` | Validated environment, dependency wiring |
| `common/errors`, `logging`, `middleware`, `security`, `utils` | Error envelope, logger and monitoring, request id / validation / idempotency / audit / release / client-version middleware, authentication, RBAC, rate limits |
| `modules/<domain>/` | routes · controller · service · repository · policy · `__tests__`. Built: `users`, `administration` (staff, approvals), `audit-logs`, `payments`, `order-orchestration`, `ledger`, `fraud`, `settlements`, `health`. Further modules (`customers`, `shops`, `riders`, `service-areas`, `dispatch`, `routing`, …) are created with their slice |
| `integrations/` | Outside services behind ports: `supabase` now; `mpesa`, `sms`, `maps`, `storage` with their slices |
| `database/` | Connection pool, Redis, idempotency store |
| `routes/` | `/v1` composition |
| `realtime/` | Authenticated Socket.IO |
| `jobs/` | Worker jobs, queue names and the heartbeat. Lint keeps HTTP code (`express`, `modules/`, `routes/`, `middleware/`) out of `jobs/` and `worker.ts`; a guard test keeps money movement out |
| `config/worker-env.ts` | The worker's smaller configuration: no service-role key, no payment credentials (D-17) |
| `events/` | Domain events, with Slices C–E |

Shared request/response schemas stay in `shared/validation` so clients reuse them; schemas used inside one module
only stay in that module.

## Rules that keep the apps independent

- An application imports `shared/` packages, never another application (`../shop/…` or `@mtaani/backend` from `customer/` fails lint).
- Client code (mobile, auth, design-system/native, admin browser code) cannot import server-only modules (`pg`,
  `ioredis`, `bullmq`, Node built-ins, test helpers) or read non-public environment variables.
- Server code cannot import mobile-only packages.
- Each deploy workflow triggers on its application, every shared package it uses, `pnpm-lock.yaml` and itself — checked by
  `scripts/ci/src/check-workflow-paths.mjs`.
