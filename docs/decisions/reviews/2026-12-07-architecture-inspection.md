# Architecture inspection · 2026-12-07

Inspection of the repository against the owner's brief *"Mtaani — Project architecture and structure requirements"*
(received 2026-12-07). Nothing was built or moved; this records what exists, where it differs from the brief,
and the decisions needed before any restructuring or new phase starts.

## 1. Baseline (verified today)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | OK (pnpm 10.28, Node 22) |
| `pnpm lint` | OK |
| `pnpm typecheck` | OK — 14 workspaces |
| `pnpm test` (with `pnpm db:test:start`: Postgres 16 + Redis) | **166 passed**: api 74, tokens 38, supabase 19, utils 17, schemas 11, worker 3, admin 2, region-benchmark 2 |
| `pnpm test` without the test database | worker suite fails with `TEST_DATABASE_URL is not set` (expected; CI provides service containers) |

Delivered so far (git history and `docs/product/implementation-plan.md`):

- **Phase 0 foundations**: monorepo (pnpm + Turborepo), strict TS, ESLint/Prettier, CI, tokens checked against
  `design/mtaani.css`, Zod schemas, money/phone/date utils, OpenAPI → generated client with drift check.
- **Database** (`supabase/migrations/0001–0004`): `profiles`, `user_roles`, `staff_members`, `consents`,
  `config_values` (versioned, approval-gated), `approval_requests` (DB-level maker-checker), `audit_log`
  (append-only, hash-chained), `idempotency_keys`; RLS deny-by-default on every table; custom access-token hook.
- **API** (Express 5): auth (Supabase JWT, AAL2 for staff), RBAC, validation, idempotency, rate limiting, request IDs,
  masked structured logging, audit middleware; modules users, staff/approvals, audit, payments-mode (D-17 gate),
  order state machine, commission, auto-hold policy (D-16), float (D-18), health.
- **Worker** (BullMQ): approval escalation only; a test guarantees no job moves money.
- **Slice A (identity)**: phone sign-in for customer, shop and rider apps; staff email + password + TOTP, invites,
  authenticator setup, password reset, approvals inbox, audit log, my-security in admin.
- **Specs**: decision register (D-1…D-21), screen register (119 designed + 43 pending screens), journeys, DB, API,
  screen→endpoint map, financial, fraud, hosting/KDPA, open decisions, technical architecture; ADR 0001.
- **Designs**: `design/screens/` 121 frames (119 screens + 2 layout specs), boards, prototypes, `mtaani.css`.

The brief's §9 (screen inventory, mapping, missing screens, rule dependencies) is **already met** by
`docs/product/screen-register.md`, `docs/api/screen-endpoint-map.md` and `docs/decisions/open-decisions.md`.

## 2. Brief vs repository

ADR 0001 records an earlier owner-supplied tree (2026-12-01). The new brief describes a different tree.
Differences, with what each change would involve:

### 2.1 Top level

| Brief | Repository | Gap / cost |
|---|---|---|
| `apps/customer-mobile`, `shop-mobile`, `rider-mobile`, `admin-web`, `api` | `apps/customer`, `shop`, `rider`, `admin`, `api`, **`worker`** | Rename = mechanical (paths in CI, turbo filters, EAS, docs). `worker` is not in the brief (brief puts `jobs/` inside `api`) |
| `infrastructure/supabase/{migrations,seed,functions,config}`, `docker/`, `deployment/`, `monitoring/` | `supabase/` at root (+ `policies/`, `templates/`, `tests/`), `infra/` (compose, env templates, scripts) | Supabase CLI supports `--workdir infrastructure`. `deployment/` and `monitoring/` don't exist yet |
| `scripts/` | `infra/scripts/`, `tools/region-benchmark` | Move or keep |
| `.env.example` at root | `infra/env/{api,admin,mobile,worker}.env.example` | Brief also asks per-app env config; both can coexist |
| `docs/{product,architecture,database,api,security,payments,fraud,operations,decisions,development}` | `docs/spec/00–11`, `docs/adr/`, `docs/ops/` | Re-file, see §2.6 |

### 2.2 Shared packages

| Brief | Repository | Gap |
|---|---|---|
| `types` | `packages/types` (enums) | — |
| `validation` | `packages/schemas` (Zod) | Rename only |
| `api-client` | `packages/api-client` (generated) | — |
| `auth` | `packages/ui/src/auth` (mobile session, OTP flow) | Split out of `ui` |
| `shared-utils` | `packages/utils` | Rename only |
| `constants` | Spread: `apps/*/src/constants/screens.ts`, `apps/api/src/config/pilot-settings.ts` | New; pilot **values** stay in `config_values`, not constants |
| `design-system` | `packages/tokens` + `packages/ui` (RN) + `apps/admin/components` (web) | Merge or keep tokens/ui split |
| `config` | `packages/config` | — |
| `permissions` | **Missing.** API checks roles per route (`requireStaff([...])`); admin has its own `lib/rbac.ts` | Real gap: no single permission matrix shared by API and admin. Mechanism can be built now; the matrix content is open (N-20, B-11) |
| — | `packages/supabase` (typed client, test helpers, drift tests) | Not in brief; keep (could live under `infrastructure/`) |

### 2.3 Mobile apps

| Brief | Repository | Gap |
|---|---|---|
| `src/{components,features/*,hooks,services,stores,navigation,theme,constants,utils,types}`, `tests/` | `src/{constants,features(empty),lib}`; no `tests/` | Folders created as slices need them (ADR 0001 "no empty placeholder modules"); no mobile test runner yet |
| Routes `(auth)`, `(tabs)`, `orders/`, `checkout/`, `profile/` | `(auth)`, `(tabs)/{orders,help,me}`, `request/`, `quotes/[requestId]`, `checkout/[orderId]`, `track/[orderId]` | Equivalent; names follow the designed flows |
| No API calls in screens | Slice A screens call the shared `AuthProvider`; no direct DB writes | OK so far |

### 2.4 Admin

| Brief | Repository | Gap |
|---|---|---|
| `src/{components,features,services,hooks,stores,permissions,schemas,types,utils}` | `components/`, `lib/` (api, env, rbac, session, supabase) at app root | Move under `src/` and split `lib/` |
| Routes by domain | `(dashboard)/…` with 26 domain routes + approvals, holds, float, verification, account/security | Equivalent |
| Role-based access + maker-checker | Staff AAL2, role-filtered nav, maker-checker enforced in domain, API and DB | Page-level permission matrix open (N-20) |

### 2.5 Backend

| Brief | Repository | Gap |
|---|---|---|
| `common/{errors,middleware,logging,security,utils}` | `lib/` (errors, logger, db, redis, idempotency) + `middleware/` | Re-file |
| `database/`, `routes/`, `events/`, `jobs/` | `lib/db.ts`, `routes.ts`, — , worker app | `events/` arrives with order events (slice C) |
| `integrations/{mpesa,sms,maps,storage}` | `integrations/sms` | Others arrive with their slices |
| 23 modules incl. `order-orchestration`, `fraud`, `audit-logs`, `administration`, `customers`, `shops`, `riders`, `service-areas`, `dispatch`, `routing`… | 9 modules: `users`, `staff`, `audit`, `orders`, `ledger`, `payments`, `risk`, `settlements`, `health` | Names differ (`orders`→`order-orchestration`, `risk`→`fraud`, `audit`→`audit-logs`, `staff`→`administration`); the rest are created with their phase |
| Per module: routes · controllers · services · repositories · **schemas · types · policies** · tests | routes · controller · service · repository · policy (where needed) · `__tests__`; schemas live in `packages/schemas` | Brief wants module-local `schemas`/`types`; repo shares them so clients reuse them. Proposal: shared request/response schemas stay in `packages/validation`; module-internal ones in the module |

### 2.6 Documentation

| Brief document | Existing source | Status |
|---|---|---|
| README.md | `README.md` | Exists |
| PROJECT_STRUCTURE.md | `docs/decisions/adr/0001-repository-structure.md`, README layout table | **Missing as named** |
| SYSTEM_ARCHITECTURE.md | `docs/architecture/SYSTEM_ARCHITECTURE.md` | Rename/extend |
| DATABASE_SCHEMA.md | `docs/database/database-requirements.md` (requirements, not as-built) | Needs as-built table list with purpose and relationships |
| API_DOCUMENTATION.md | `docs/api/api-requirements.md`, `apps/api/openapi/openapi.json` | No Swagger UI served yet |
| AUTHENTICATION_AND_PERMISSIONS.md | Spread over 04, 11, decision register §0.2 | **Missing** |
| PAYMENT_ARCHITECTURE.md | `docs/payments/PAYMENT_ARCHITECTURE.md` | Rename |
| FRAUD_AND_RISK.md | `docs/fraud/FRAUD_AND_RISK.md` | Rename |
| SECURITY_REQUIREMENTS.md | 11 §11.2, 09 | **Missing as one document** |
| DEPLOYMENT_GUIDE.md | — | **Missing** (no staging/production yet, D-13) |
| ENVIRONMENT_VARIABLES.md | `infra/env/*.env.example`, `apps/api/src/config/env.ts` | **Missing** |
| TESTING_STRATEGY.md | 11 §11.6 | **Missing** |
| CHANGELOG.md | git history | **Missing** |
| DECISION_REGISTER.md | `docs/decisions/DECISION_REGISTER.md` | Rename |

### 2.7 Engineering standards (brief §7–8)

| Standard | State |
|---|---|
| Strict TS, centralised errors, structured logging, validation, `/v1` versioning, rate limiting, authn/authz, idempotency, audit, maker-checker, admin MFA, RLS, no service-role key in clients | **In place** |
| Immutable financial records, double-entry ledger | Commission rule and append-only mechanism exist; **ledger tables not yet created** (slice D) |
| Background jobs | Worker with one job; timeouts and notifications arrive with slices C/E |
| Webhook signature verification, reconciliation | Not yet (slice D; Daraja has no signature, so IP allow-list + server-side status query is the plan) |
| Monitoring and error tracking | **Not in place.** No vendor chosen |
| Backup and recovery procedures | **Not documented** (no production project yet, D-13) |
| Separate dev / staging / production | Local and CI only; staging waits for the region decision |
| Mobile and end-to-end testing | **Not in place** (no Jest/RNTL for apps, no Playwright/Maestro) |
| Swagger UI | Contract generated; not served |

## 3. Inconsistencies found in the docs

1. `docs/product/screen-register.md`: the per-screen tables still say *Not started* / *Navigation shell only* for C01–C05, C38,
   C42–C43, R01, R23–R24, S01, A01, A16, A18, A22–A26, while §1.6 of the same file says they are built.
2. Slice A designs are still *Awaiting approval* although the slice was built on the owner's instruction
   (register §0.2). Approval of R23–R24, C42–C43, A22–A26 and A16-1024/390 should be recorded.
3. `docs/product/implementation-plan.md` §8.0.2 says `packages/types` was folded into `packages/schemas`; it exists again
   (ADR 0001, 11 §11.1).
4. `docs/spec/README.md` and `08` say "Phase 0 built" with no mention that Slice A is built.

## 4. Phase plan: brief vs existing slices

| Brief phase | Existing slices | Note |
|---|---|---|
| 0 Foundations | Phase 0 | Done; the structure delta in §2 is the remaining work |
| 1 Identity and access | A (built), B (shop/rider onboarding, verification, shop staff) | B designs partly pending (SP-1, SP-2, SP-7, SP-8, RP-2, AP-1) |
| 2 Core marketplace | C | Blocked by B-1 pilot area, B-2 categories, B-5 timeouts |
| 3 Fulfilment and delivery | E | **Order differs**: existing plan puts payment (D) before delivery (E) because nothing is dispatched unpaid. Doing 3 before 4 would need a payment stand-in, which conflicts with "no fake functionality" |
| 4 Financial systems | D, F (refunds), G | Production money off until L-1 and S-1…S-5 (D-17) |
| 5 Fraud and administration | H, I (+ admin parts of every slice) | Maker-checker, approvals and audit already built |
| 6 Testing and launch | — | — |

## 5. Decisions needed before changing anything

| # | Question | Recommendation |
|---|---|---|
| Q-1 | Adopt the new tree (superseding ADR 0001), or keep the current tree and only fill the real gaps? | Adopt the **names** where they add clarity (`*-mobile`, `admin-web`, `validation`, `shared-utils`, `permissions`, `auth`, `docs/` sections, the 14 named documents), in one mechanical commit with all 166 tests green before and after. Record it as ADR 0002 |
| Q-2 | Keep `apps/worker` as a separate process, or move jobs into `apps/api/src/jobs`? | Keep the worker process (independent scaling and restarts; it never imports API code). Put job *definitions* that the API enqueues in `apps/api/src/jobs` |
| Q-3 | Move `supabase/` to `infrastructure/supabase/`? | Yes, with `--workdir infrastructure` in scripts and CI; keep readable `policies/` copies and drift tests |
| Q-4 | `tokens` + `ui` → one `design-system` package? | One package with `tokens`, `native` and `web` entry points, so admin and mobile share tokens without RN in the web bundle |
| Q-5 | Phase order: fulfilment (3) before payments (4)? | Keep payments (sandbox) before dispatch, as the current plan does |
| Q-6 | Monitoring/error tracking vendor | Sentry (Expo, Next.js and Node SDKs; EU data region) — needs the owner's approval and a data-protection note (09) |
| Q-7 | Mobile and E2E test tools | Jest + React Native Testing Library per app; Maestro for mobile flows; Playwright for admin |
| Q-8 | Module renames (`orders`→`order-orchestration`, `risk`→`fraud`, `audit`→`audit-logs`, `staff`→`administration`) | Adopt with the restructure |

Still open from earlier and blocking later phases: B-1, B-2, B-3, B-5, B-7, B-8, B-10, B-11/N-20, L-1…L-5, S-1…S-5,
A-1…A-9 (see `docs/decisions/DECISION_REGISTER.md` and `docs/decisions/open-decisions.md`).
