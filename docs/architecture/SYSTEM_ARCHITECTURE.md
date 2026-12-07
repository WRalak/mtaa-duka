# System architecture

As built (Phase 0 and Slice A, updated 2026-12-07), plus the planned shape of later slices. Decisions referenced are in `docs/decisions/DECISION_REGISTER.md`.

## 11.1 Components
```
 Customer app (Expo)  Shop app (Expo)  Rider app (Expo)        Mtaani Ops (Next.js)
        │  Supabase Auth (phone OTP via Africa's Talking)       │  Supabase Auth (email+password+TOTP, AAL2)
        └──────────────── HTTPS /v1 (typed client) ─────────────┘
                                   │
                  backend/ API  (Express 5)  ── only writer of business state
                         │      │       │
        Supabase Postgres ──────┘       └── Redis (rate limits, queues, rider GEO later)
        (RLS everywhere; audit, approvals,            │
         config, ledger later)                backend/ worker (BullMQ, same image)
                                              Phase 0: approval escalation only
 External (later slices): Daraja (sandbox until D-17 gate), Africa's Talking, FCM, Google Maps (via MapsProvider port)
```

Repository layout: [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) (ADR 0004: five top-level applications). Each app is built, configured, versioned and
deployed on its own: [DEPLOYMENT_GUIDE.md](../operations/DEPLOYMENT_GUIDE.md) (ADR 0003).

| Component | Tech | State (2026-12-07) |
|---|---|---|
| `customer`, `shop`, `rider` | Expo SDK 58, RN 0.88, Expo Router, NativeWind 4, EAS Build/Update | Slice A sign-in built (shared `AuthProvider`/`AuthStack` in `shared/auth`: Supabase session in SecureStore, `Stack.Protected` split between `(auth)` and signed-in routes). Route groups `(auth)`, `(tabs)` and flow folders showing "not built yet". `src/services` (query client), `src/constants` (route → screen IDs). Environment-specific app ids and names (`app.config.ts` + `@mtaani/config/expo-app-config`); `X-Client` header on every API call; Jest + RNTL tests and Maestro flows in `tests/` |
| `admin` | Next.js 16 (standalone output), Tailwind 3 + shared preset | `app/(auth)` (login, invite, reset password) and `app/(dashboard)` routes per sidebar item; `src/components`, `src/services` (API, Supabase, session), `src/permissions` (role-filtered nav from `@mtaani/permissions`). Runtime configuration read on the server (no `NEXT_PUBLIC_*`), nonce CSP in `proxy.ts`, `/api/health`, Sentry in `instrumentation.ts`, Playwright smoke tests |
| `backend` (API, `src/server.ts`) | Express 5, Zod 4, jose, pino, Socket.IO, Swagger UI | `src/config` (env, deps), `src/common/{errors,logging,middleware,security}`, `src/database`, `src/integrations/supabase`, `src/modules/` (users, administration, approvals, audit-logs, payments mode, order-orchestration state machine, ledger commission, fraud auto-hold policy, settlements float, health), `src/routes`, `src/realtime`. `/health/live`, `/health/ready` (drains on SIGTERM), `x-mtaani-version`, client version gate (426, off until configured), `/docs` outside production |
| `backend` (worker, `src/worker.ts`) | BullMQ 6 | Same package and image as the API, its own Render service and smaller configuration (`src/config/worker-env.ts`). `src/jobs/approval-escalation.ts` calling the shared SQL function; Redis heartbeat; guard test: no job touches holds, payouts, float or B2C |
| `shared/types` | TypeScript | Single lists of enum values (order states, roles, hold triggers, error codes…) |
| `shared/validation` | Zod 4 | Schemas built from `types`; API request/response shapes and the OpenAPI source |
| `shared/utils` | TypeScript | Money (whole KSh, half-up), Kenyan phone normalise/mask/format, EAT dates, version compare and `X-Client` parsing |
| `shared/constants` | TypeScript | API prefix, header names, environments, app identities (package ids, schemes), time zone, currency |
| `shared/permissions` | TypeScript | Role → permission map, maker-checker decider roles, admin page permissions and the A15 role matrix |
| `shared/design-system` | TypeScript, React Native | `tokens` (verified against `docs/design/mtaani.css`), `preset` (Tailwind for NativeWind and admin), `native` (Button, Badge, Card, Field, PhoneInput, Otp, Toast, Sheet, Money, Text, icons…), central Satoshi config |
| `shared/auth` | React Native | Phone + SMS code sign-in, secure session storage, wrong-code lock, `X-Client` header |
| `shared/supabase-client` | supabase-js | Typed client for safe client reads; test helpers; drift tests (types vs DB, readable SQL copies vs migrations) |
| `shared/api-client` | openapi-fetch | Generated from `backend/openapi/openapi.json` |
| `shared/config` | — | tsconfig, ESLint (incl. import boundaries between deployables), Prettier, Expo app config helper, Jest preset |
| `supabase` | Supabase CLI (`--workdir infrastructure`) | `migrations/0001–0004` (+ `down/`), readable `schema/` copies, dev-only `seed/`, `functions/send-sms`, auth templates, test shim |
| `infrastructure/docker`, `deployment`, `monitoring` | Docker, Render Blueprint | Images for the backend (API and worker run the same image) and admin; local Postgres + Redis; one Blueprint per environment; alert list |
| `scripts/` | Node | `test-db.sh`, `region-benchmark` (D-20), `ci/` (bundle secret scan, workflow path check, migration rules, Render deploy, release wait) |

## 11.2 Security controls in place
- **Authentication:** Supabase JWT verified by the API (HS256 secret or JWKS). Staff routes require a staff role **and** an AAL2 (MFA) session.
- **Authorisation:** RBAC middleware; RLS enabled on every table with deny-by-default; clients have read-only policies on their own rows; the API reads user data under the user's RLS scope as a second line of defence.
- **Maker-checker:** enforced three times — domain rule, API error `SELF_APPROVAL_FORBIDDEN`, database CHECK `decided_by <> requested_by`. Decided requests are frozen by trigger.
- **Immutable history:** audit log and consents are append-only (triggers block UPDATE/DELETE/TRUNCATE for everyone, privileges revoked from the service role); audit entries are hash-chained and a verifier detects tampering. Published config is immutable; changes are new versions.
- **Idempotency:** required on decision endpoints; same key + same body replays; different body → 409.
- **Logging:** request IDs on every response; phone numbers masked in every log line; secrets and auth headers redacted.
- **Rate limits:** per IP and per user (Redis in production, required by env validation).
- **Payments gate (D-17):** `payments.mode` defaults to sandbox; production is refused unless both legal and Safaricom sign-off references are recorded.

## 11.3 Realtime (planned, unchanged)
Order status via Supabase Realtime private broadcast channels fed from the database in the same transaction; rider GPS via Socket.IO with the Redis adapter, sampled to Postgres. See `docs/api/api-requirements.md` §3.8.

## 11.4 Fonts (D-21)
Satoshi is required. `shared/design-system/src/tokens/fonts.manifest.ts` is generated from the files in `shared/design-system/fonts/` (`pnpm --filter @mtaani/design-system fonts:sync`). With no files, `fontStatus = 'awaiting-files'` and every app uses the platform system font as a development fallback. Screens never reference fonts directly, so adding the files changes no screen code. Typography is not signed off until then.

## 11.5 Environments
| Environment | Database | Servers | Payments | Status |
|---|---|---|---|---|
| Local | Supabase local (Docker) or `scripts/test-db.sh` / `infrastructure/docker/docker-compose.yml` (Postgres 16 + Redis) | `pnpm dev:backend`, `dev:worker`, `dev:admin`, `dev:customer` … | Sandbox | Available |
| CI | Postgres 16 + Redis service containers | — | None | `.github/workflows/ci.yml` and the per-app workflows |
| Benchmark | Two temporary Supabase projects (Frankfurt, Singapore), fake data | — | None | Approved (D-20); to run from Kenya |
| Staging | Non-production Supabase project, fake data (H-10) | Render, `api.staging.` / `admin.staging.mtaani.co.ke` | Daraja sandbox | Waits on A-10 (domain/DNS) and accounts |
| Production | Supabase in the chosen region | Render, `api.` / `admin.mtaani.co.ke` | Live only after D-17 gate | **Not created** (D-13) |

## 11.6 Quality gates (CI)
Per pull request (`ci.yml`): lint with import-boundary rules, CI-script tests, workflow trigger-path check, migration
rules, typecheck and tests of the affected workspaces, OpenAPI and client in sync, no breaking `/v1` change since the
last `backend@` release. Per app (its own workflow): typecheck and tests of the app and every package it uses, production
build, client bundle secret scan (admin and mobile). 213 tests at 2026-12-07 (backend 88 incl. worker, design-system 38,
supabase-client 19, utils 19, validation 11, customer 11, ci-scripts 8, permissions 5, constants 4, shop 3, rider 3,
admin 2, benchmark 2) plus Playwright admin smoke tests. Details: [TESTING_STRATEGY.md](../development/TESTING_STRATEGY.md).
