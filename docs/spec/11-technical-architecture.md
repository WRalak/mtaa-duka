# 11 · Technical architecture

As built in Phase 0 (2026-12-01), plus the planned shape of later slices. Decisions referenced are in `00-decision-register.md`.

## 11.1 Components
```
 Customer app (Expo)  Shop app (Expo)  Rider app (Expo)        Mtaani Ops (Next.js)
        │  Supabase Auth (phone OTP via Africa's Talking)       │  Supabase Auth (email+password+TOTP, AAL2)
        └──────────────── HTTPS /v1 (typed client) ─────────────┘
                                   │
                         apps/api  (Express 5)  ── only writer of business state
                         │      │       │
        Supabase Postgres ──────┘       └── Redis (rate limits, queues, rider GEO later)
        (RLS everywhere; audit, approvals,            │
         config, ledger later)                apps/worker (BullMQ)
                                              Phase 0: approval escalation only
 External (later slices): Daraja (sandbox until D-17 gate), Africa's Talking, FCM, Google Maps (via MapsProvider port)
```

Repository layout: owner-supplied tree, recorded with its deviations in `docs/adr/0001-repository-structure.md`.

| Component | Tech | Phase 0 state |
|---|---|---|
| `apps/customer`, `apps/shop`, `apps/rider` | Expo SDK 58, RN 0.88, Expo Router, NativeWind 4 | Slice A sign-in built (shared `AuthProvider`/`AuthStack` in `packages/ui/src/auth`: Supabase session in SecureStore, `Stack.Protected` split between `(auth)` and signed-in routes). Route groups `(auth)`, `(tabs)` and flow folders (`request/`, `quotes/[requestId]/`, `checkout/[orderId]/`, `track/[orderId]/`; shop `request/[id]/`, `order/[id]/`, `payout/`; rider `job/[id]/`, `support/`) showing "not built yet"; `src/features`, `src/lib` (query client), `src/constants` (route → screen IDs); providers: query, theme, fonts; Android bundles build; only rider enables background location |
| `apps/admin` | Next.js 16, Tailwind 3 + shared preset | `(auth)` (login, invite, reset password) and `(dashboard)` with explicit routes for every sidebar item; `components/` (Sidebar from A16, Badge, Panel…); `lib/rbac.ts` role-filtered nav (tested) |
| `apps/api` | Express 5, Zod, jose, pino, Socket.IO | `config/` (env, pilot settings), `lib/` (db, redis, logger, errors, idempotency store, Supabase admin client), `middleware/` (auth, rbac, validate, idempotency, rate-limit, request-id, error-handler, audit), `modules/` (users, staff approvals, audit, payments mode, orders state machine, ledger commission, risk auto-hold policy, settlements float, health), `routes.ts`, `realtime/` (JWT-authenticated Socket.IO), `openapi/` |
| `apps/worker` | BullMQ 6 | `jobs/approval-escalation.ts` calling the shared SQL function; guard test: no job touches holds, payouts, float or B2C |
| `packages/types` | TypeScript | Single lists of enum values (order states, roles, hold triggers, error codes…) |
| `packages/schemas` | Zod 4 | Schemas built from `types`; API request/response shapes |
| `packages/utils` | TypeScript | Money (whole KSh, half-up, cents boundary), Kenyan phone normalise/mask/format, EAT dates |
| `packages/tokens` | TypeScript | Tokens verified against `design/mtaani.css`; Tailwind preset for NativeWind and admin; central Satoshi config |
| `packages/ui` | React Native + NativeWind | Button (all `.btn` variants), Badge, RiskBadge, Card, Chip, Field, Input, PhoneInput, Otp, Toast, Sheet, Skeleton, EmptyState/ErrorState, MoneyText, Text, icons |
| `packages/supabase` | supabase-js | Typed client for safe client reads; test helpers; drift tests (types vs DB, readable SQL copies vs migrations) |
| `packages/api-client` | openapi-fetch | Generated from `apps/api/openapi/openapi.json` |
| `supabase/` | Supabase CLI layout | `migrations/0001_core`, `0002_pilot_config`, `0003_approval_escalation` (+ down scripts), readable `policies/` and `functions/`, dev-only `seed/`, test shim |
| `infra/` | — | docker-compose (Postgres 16, Redis 7), env templates, `scripts/test-db.sh` |
| `tools/region-benchmark` | supabase-js | Frankfurt vs Singapore measurement (D-20) |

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
Order status via Supabase Realtime private broadcast channels fed from the database in the same transaction; rider GPS via Socket.IO with the Redis adapter, sampled to Postgres. See `04-api-requirements.md` §3.8.

## 11.4 Fonts (D-21)
Satoshi is required. `packages/tokens/src/fonts.manifest.ts` is generated from the files in `packages/tokens/fonts/` (`pnpm --filter @mtaani/tokens fonts:sync`). With no files, `fontStatus = 'awaiting-files'` and every app uses the platform system font as a development fallback. Screens never reference fonts directly, so adding the files changes no screen code. Typography is not signed off until then.

## 11.5 Environments
| Environment | Database | Payments | Status |
|---|---|---|---|
| Local | Supabase local (Docker) or `infra/scripts/test-db.sh` / `infra/docker-compose.yml` (Postgres 16 + Redis) | Sandbox | Available |
| CI | Postgres 16 + Redis service containers | None | `.github/workflows/ci.yml` |
| Benchmark | Two temporary Supabase projects (Frankfurt, Singapore), fake data | None | Approved (D-20); to run from Kenya |
| Staging | Non-production Supabase project | Daraja sandbox | After region decision |
| Production | Supabase in the chosen region | Live only after D-17 gate | **Not created** (D-13) |

## 11.6 Quality gates (CI)
Lint · typecheck (all workspaces) · 166 tests (api 74, tokens 38, supabase 19, utils 17, schemas 11, worker 3, admin 2, benchmark 2) · OpenAPI and client in sync · admin, API and worker production builds; Android bundles for the three apps verified with `expo export`.
