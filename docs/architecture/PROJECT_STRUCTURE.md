# Project structure

An npm workspaces + Turborepo monorepo for **code organisation, not one deployment**: every app is built, configured, versioned
and deployed on its own ([DEPLOYMENT_GUIDE.md](../operations/DEPLOYMENT_GUIDE.md)). Shared code lives in packages;
apps never import each other (lint rule). Layout adopted from the owner's brief (ADR 0002, superseding ADR 0001).

```
apps/
  customer-mobile/   Mtaani — customer app (Expo, ke.mtaani.customer)
  shop-mobile/       Mtaani Duka — shop app (Expo, ke.mtaani.duka)
  rider-mobile/      Mtaani Rider — rider app (Expo, ke.mtaani.rider)
  admin-web/         Mtaani Ops — staff dashboard (Next.js)
  api/               Express API — the only writer of business state
  worker/            BullMQ background jobs (separate process, Q-2)
packages/
  types/             Enum lists and shared types (order states, roles, error codes…)
  validation/        Zod schemas: API requests/responses, OpenAPI source
  api-client/        Typed client generated from the API's OpenAPI document
  auth/              Mobile phone sign-in (provider, screens, secure session, wrong-code lock)
  permissions/       Staff permissions, maker-checker roles, admin page rules, A15 matrix
  shared-utils/      Money (integer KSh), Kenyan phones, dates (EAT), versions
  constants/         API prefix, header names, environments, app identities, currency, time zone
  design-system/     tokens · Tailwind preset · native components · central fonts
  supabase/          Typed Supabase client, test helpers, drift tests
  config/            tsconfig, ESLint (with deployment boundaries), Prettier, Expo app config, Jest preset
infrastructure/
  supabase/          config.toml, migrations (+ down), seed (dev only), functions (Edge), config templates, schema copies
  docker/            api / worker / admin-web Dockerfiles, docker-compose for local Postgres + Redis
  deployment/        Render Blueprint (one per environment)
  monitoring/        What reports where; alert list
docs/                product · architecture · database · api · security · payments · fraud · operations · decisions · development
design/              Approved designs (source of truth for appearance)
scripts/             test-db.sh · region-benchmark · ci/ (bundle scan, workflow paths, migration rules, deploy helpers)
.github/             workflows (one per deployable + ci.yml), actions/setup
```

## Inside an app

**Mobile** (`apps/*-mobile`): `app/` holds Expo Router routes (`(auth)`, `(tabs)`, flow folders); `src/` holds
`components`, `features`, `hooks`, `services`, `stores`, `navigation`, `theme`, `constants`, `utils`, `types` as they
gain content (Git keeps no empty folders); `tests/` holds Jest tests and `tests/e2e` Maestro flows. `app.config.ts`
keeps the production identity and adds the environment through `@mtaani/config/expo-app-config`; `eas.json` defines the
development, staging and production builds.

**Admin** (`apps/admin-web`): `app/` routes by domain (`(auth)`, `(dashboard)/approvals`, `audit`, `staff`, …,
`api/health`); `src/{components,features,services,hooks,stores,permissions,schemas,types,utils}` as they gain content; `proxy.ts`
(CSP, session, release header); `instrumentation.ts` (Sentry); `tests/` (Vitest) and `e2e/` (Playwright).

**API** (`apps/api/src`):

| Folder | Holds |
|---|---|
| `config/` | Validated environment, dependency wiring |
| `common/errors`, `logging`, `middleware`, `security`, `utils` | Error envelope, logger and monitoring, request id / validation / idempotency / audit / release / client-version middleware, authentication, RBAC, rate limits |
| `modules/<domain>/` | routes · controller · service · repository · policy · `__tests__`. Built: `users`, `administration` (staff, approvals), `audit-logs`, `payments`, `order-orchestration`, `ledger`, `fraud`, `settlements`, `health`. Further modules (`customers`, `shops`, `riders`, `service-areas`, `dispatch`, `routing`, …) are created with their slice |
| `integrations/` | Outside services behind ports: `supabase` now; `mpesa`, `sms`, `maps`, `storage` with their slices |
| `database/` | Connection pool, Redis, idempotency store |
| `routes/` | `/v1` composition |
| `realtime/` | Authenticated Socket.IO |
| `jobs/`, `events/` | Job definitions the API enqueues and domain events, with Slices C–E |

Shared request/response schemas stay in `packages/validation` so clients reuse them; schemas used inside one module
only stay in that module.

## Rules that keep the apps independent

- An app imports packages, never another app.
- Client code (mobile, auth, design-system/native, admin browser code) cannot import server-only modules (`pg`,
  `ioredis`, `bullmq`, Node built-ins, test helpers) or read non-public environment variables.
- Server code cannot import mobile-only packages.
- Each deploy/build workflow triggers on its app, every package it uses, the lockfile and itself — checked by
  `scripts/ci/src/check-workflow-paths.mjs`.
