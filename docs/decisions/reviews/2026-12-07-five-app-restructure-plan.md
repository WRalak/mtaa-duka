# Five top-level applications — migration plan

- **Status:** for approval. Nothing has been moved yet.
- **Date:** 2026-12-07
- **Request:** the root shows the applications `customer/`, `shop/`, `rider/`, `admin/` and `backend/`, plus
  `supabase/`, `shared/`, `docs/`, `infrastructure/` and `scripts/`. pnpm workspaces + Turborepo. Each application is
  independently buildable, configurable, hosted and deployed. The backend owns business logic, permissions, order
  orchestration, payments, fraud and finance.
- **Supersedes, once approved:** the `apps/` + `packages/` layout of ADR 0002 and the npm decision Q-9 (made earlier
  today). Recorded as ADR 0004.

## 1. What exists today

| Path | Files | What it is | Tests |
|---|---|---|---|
| `apps/customer-mobile` | 42 | Expo app *Mtaani*: Slice A sign-in, profile, change phone; flow shells for later slices | 11 Jest |
| `apps/shop-mobile` | 35 | Expo app *Mtaani Duka*: onboarding and sign-in; shells | 3 Jest |
| `apps/rider-mobile` | 32 | Expo app *Mtaani Rider*: onboarding and sign-in; shells | 3 Jest |
| `apps/admin-web` | 82 | Next.js *Mtaani Ops*: staff sign-in + TOTP, invites, approvals, audit, staff, security; Playwright smoke | 2 Vitest + e2e |
| `apps/api` | 71 | Express API: users, administration, approvals, audit, payments mode, order state machine, ledger commission, fraud hold policy, settlements float, health, realtime, OpenAPI | 84 Vitest |
| `apps/worker` | 12 | BullMQ process: approval escalation, heartbeat. Imports no API code (calls a SQL function) | 4 Vitest |
| `packages/*` (10) | 90 | types, validation, api-client, auth, permissions, shared-utils, constants, design-system, supabase client, config | 96 Vitest |
| `infrastructure/supabase` | 29 | Migrations 0001–0004 (+ down), seed, `send-sms` Edge Function, auth templates, readable schema copies | via packages/supabase |
| `infrastructure/{docker,deployment,monitoring}` | 6 | Dockerfiles, docker-compose, Render Blueprint, alerts | — |
| `scripts/` | 17 | `ci/` checks and deploy helpers, `region-benchmark`, db scripts | 10 Vitest |
| `design/` | 165 | Approved design exports: 121 screen frames (`F-C` 43, `F-S` 26, `F-R` 24, `F-A` 28), multi-app boards, prototypes, `mtaani.css` | tokens tested against `mtaani.css` |
| `docs/` | 30 | PRD, specs, 14 named documents, ADRs, reviews | link check |
| `.github/` | 12 | `ci.yml`, one workflow per deployable, reusable release workflows | actionlint |

All 213 tests pass on the current layout. Every file below is moved with `git mv`, so history is kept and nothing is
deleted or rewritten.

## 2. Target layout

```
customer/          Mtaani — Expo React Native + TypeScript          (@mtaani/customer)
shop/              Mtaani Duka — Expo React Native + TypeScript     (@mtaani/shop)
rider/             Mtaani Rider — Expo React Native + TypeScript    (@mtaani/rider)
admin/             Mtaani Ops — Next.js + TypeScript                (@mtaani/admin)
backend/           Express + TypeScript: API and background jobs    (@mtaani/backend)
supabase/          Supabase project: config.toml, migrations, seed, functions, templates, schema copies, tests
shared/            Code shared by the applications (libraries, not applications)
  types/  validation/  api-client/  auth/  permissions/  utils/  constants/  design-system/  supabase-client/  config/
docs/              Documentation, including docs/design/ (approved designs)
infrastructure/    docker/  deployment/  monitoring/
scripts/           ci/  region-benchmark/  test-db.sh  db-reset-local.mjs  setup-env.mjs
.github/  .vscode/  package.json  pnpm-workspace.yaml  turbo.json  tsconfig.base.json  eslint.config.mjs  README.md  CHANGELOG.md
```

`pnpm-workspace.yaml` lists `customer`, `shop`, `rider`, `admin`, `backend`, `shared/*`, `scripts/ci` and
`scripts/region-benchmark`. There is no `apps/` or `packages/` folder and no application inside another.

## 3. File mapping

### Applications

| From | To | Notes |
|---|---|---|
| `apps/customer-mobile/**` | `customer/**` | Internals unchanged (`app/`, `src/`, `tests/`, `app.config.ts`, `eas.json`) |
| `apps/shop-mobile/**` | `shop/**` | same |
| `apps/rider-mobile/**` | `rider/**` | same |
| `apps/admin-web/**` | `admin/**` | Internals unchanged (`app/`, `src/`, `e2e/`, `tests/`, `proxy.ts`) |
| `apps/api/**` | `backend/**` | `src/` keeps `config`, `common`, `modules`, `integrations`, `database`, `routes`, `realtime`; entry `src/server.ts` |
| `apps/worker/src/main.ts` | `backend/src/worker.ts` | Second entry point of the backend (see decision 1) |
| `apps/worker/src/{jobs,queues.ts,heartbeat.ts}` | `backend/src/jobs/` | Job code beside the API modules it serves |
| `apps/worker/src/env.ts` | `backend/src/config/worker-env.ts` | The worker keeps its own smaller configuration: no service-role key, no payment credentials |
| `apps/worker/src/lib/db.ts` | removed in favour of `backend/src/database/db.ts` | Same pool code exists in both today |
| `apps/worker/test/**` | `backend/test/jobs/**` | Includes the guard: no job touches holds, payouts, float or B2C |

### Shared libraries

| From | To | Package name |
|---|---|---|
| `packages/types` | `shared/types` | `@mtaani/types` (unchanged) |
| `packages/validation` | `shared/validation` | `@mtaani/validation` |
| `packages/api-client` | `shared/api-client` | `@mtaani/api-client` |
| `packages/auth` | `shared/auth` | `@mtaani/auth` (mobile sign-in) |
| `packages/permissions` | `shared/permissions` | `@mtaani/permissions` |
| `packages/shared-utils` | `shared/utils` | `@mtaani/utils` (the `shared-` prefix is redundant inside `shared/`) |
| `packages/constants` | `shared/constants` | `@mtaani/constants` |
| `packages/design-system` | `shared/design-system` | `@mtaani/design-system` |
| `packages/supabase` | `shared/supabase-client` | `@mtaani/supabase-client` (renamed so it isn't confused with the root `supabase/` project) |
| `packages/config` | `shared/config` | `@mtaani/config` |

Package names are only imports. The rename touches import lines, not code.

### Database, infrastructure, scripts, docs

| From | To | Notes |
|---|---|---|
| `infrastructure/supabase/**` | `supabase/**` | The Supabase CLI's default location, so `--workdir` is dropped from scripts and CI |
| `infrastructure/docker/{api,worker,admin-web}.Dockerfile` | `infrastructure/docker/{backend,admin}.Dockerfile` | One backend image runs either the API or the worker (decision 1) |
| `infrastructure/deployment`, `monitoring` | unchanged | Service names updated |
| `scripts/**` | unchanged | Paths inside updated |
| `design/**` | `docs/design/**` | Decision 3. Kept as one folder: frames link a shared `mtaani.css` and the boards mix all four apps |
| `docs/**` | unchanged | Paths updated in the live docs. Reviews and ADRs keep their historical paths |

### Designs by application

The design files stay together (decision 3). The `F-*` prefix maps them to the applications, and each app's README
links its own frames:

| Application | Frames | Boards |
|---|---|---|
| customer | `F-C01…F-C43` (43) | C1–C7 |
| shop | `F-S01…F-S26` (26) | S1–S4 |
| rider | `F-R01…F-R24` (24) | R1–R3 |
| admin | `F-A01…F-A26` + layout specs (28) | A1–A12, F1–F3 |
| all | `mtaani.css`, Components, J1 journeys, N1 navigation, prototypes | — |

## 4. Deployables after the move

Five applications, six running services: the backend runs as two processes.

| Application | Deploys as | Workflow | Tag | Host |
|---|---|---|---|---|
| `customer` | EAS build / OTA update | `deploy-customer.yml` | `customer@x.y.z` | Google Play |
| `shop` | EAS | `deploy-shop.yml` | `shop@x.y.z` | Google Play |
| `rider` | EAS | `deploy-rider.yml` | `rider@x.y.z` | Google Play |
| `admin` | Container | `deploy-admin.yml` | `admin@x.y.z` | Render web service, `admin.mtaani.co.ke` |
| `backend` | One image, two services: API (`node dist/server.js`) and worker (`node dist/worker.js`) | `deploy-backend.yml` | `backend@x.y.z` | Render web service `api.mtaani.co.ke` + background worker |
| `supabase` | Migrations, Edge Function, auth config | `deploy-database.yml` | — (approved dispatch) | Supabase |

The rest stays as approved in ADR 0003:
- trigger paths per app, plus its `shared/*` dependencies;
- staging before production, and the same image promoted;
- second-person approval;
- rollback by previous tag;
- health checks, version headers and the 426 version gate.

App ids (`ke.mtaani.customer` …) and domains don't change. No environment exists yet, so renaming services and
images costs nothing.

## 5. Decisions needed

| # | Question | Recommendation |
|---|---|---|
| 1 | **Where does the background worker go?** Five folders leave no place for a sixth application | Inside `backend/` as a second entry point: one package, one version, one image, two Render services. The API and worker share configuration, database code and domain rules, and can never be deployed at mismatched versions. Job code stays separated (`src/jobs/`, own env schema, lint rule: jobs import no HTTP code; guard test kept). Alternative: worker logic called from the API with no separate process — rejected, a slow job would hold API requests |
| 2 | **pnpm again?** You asked for npm earlier today (Q-9, done); this brief says pnpm workspaces | Follow this brief: pnpm workspaces + Turborepo, recorded as superseding Q-9. You can install pnpm with npm, once: `npm install -g pnpm`. The VS Code tasks and README switch back. If you'd rather stay on npm, everything else in this plan works the same with npm workspaces |
| 3 | **Where do the designs go?** `design/` isn't in the requested root list | `docs/design/`, kept whole (shared stylesheet, multi-app boards), with per-app links in each app's README. Alternative: keep `design/` at the root as a sixth extra folder |
| 4 | Package names | Apps `@mtaani/customer`, `shop`, `rider`, `admin`, `backend`; `@mtaani/shared-utils` → `@mtaani/utils`; `@mtaani/supabase` → `@mtaani/supabase-client` |
| 5 | Release tags | `backend@x.y.z` replaces `api@` and `worker@` (no release exists yet); the oasdiff check compares against the last `backend@` tag |

## 6. How it will be done

1. Baseline: lint, typecheck, 213 tests, three Docker images, three `expo export` runs — all green on the current
   layout.
2. **Commit 1: moves only** (`git mv`), so Git records every file as a rename and history follows it.
3. **Commit 2: references.** The following are rewritten by script, then reviewed:
   - workspace file and package names;
   - imports;
   - tsconfig and Vitest/Jest config paths;
   - ESLint boundary globs;
   - Dockerfiles, compose, Render Blueprint;
   - workflows (names, trigger paths, path checker map);
   - VS Code tasks and launch;
   - EAS and Expo config;
   - live docs and README.

   The worker merge happens in this commit: entry point, env schema, tsup second entry, the lint rule for `src/jobs`,
   and tests moved.
4. Verify:
   - lint and typecheck;
   - all 213 tests;
   - workflow path check and actionlint;
   - backend image running as API and as worker, admin image, admin Playwright smoke;
   - `expo export` + bundle scan for the three apps;
   - local dev with the VS Code tasks;
   - markdown link check;
   - a search confirming no `apps/` or `packages/` path remains in live code or docs.
5. Docs: ADR 0004, PROJECT_STRUCTURE, DEPLOYMENT_GUIDE, ENVIRONMENT_VARIABLES, TESTING_STRATEGY, README,
   CHANGELOG, decision register (Q-9 superseded, Q-10 five-folder layout).
6. Push. A local clone needs `pnpm install` once after pulling, after deleting the old `node_modules`.

## 7. What does not change

- Application code, tests, designs and their content.
- The backend as the only writer of business state; RLS; maker-checker; the immutable audit log; payments locked to
  sandbox (D-17).
- Domains, app ids, environments, approval rules, health checks, versioning and rollback.
- Nothing is deleted. The only file with no new home is `apps/worker/src/lib/db.ts`, which duplicates
  `backend/src/database/db.ts`; its history stays in Git.
