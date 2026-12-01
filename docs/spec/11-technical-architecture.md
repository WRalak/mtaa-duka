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

| Component | Tech | Phase 0 state |
|---|---|---|
| `apps/customer`, `apps/shop`, `apps/rider` | Expo SDK 58, React Native 0.88, Expo Router, TypeScript | Tab navigation from the approved frames; tab screens show "not built yet"; Android bundles build; package IDs `ke.mtaani.customer/duka/rider`; only the rider app enables background location; EAS profiles per app |
| `apps/admin` | Next.js 16 App Router, Tailwind v4 | Sidebar generated from the approved A16 frame; all 26 routes exist as shells; "Payments: sandbox only" indicator; builds statically |
| `apps/api` | Express 5, Zod, jose, pino | Health, `/v1/me` (RLS-scoped read), approvals inbox API, audit query API, payments mode; full middleware stack |
| `apps/worker` | BullMQ 6 | `approvals.escalate` every minute; a test asserts no worker code touches holds, payouts, float or B2C |
| `packages/domain` | Pure TypeScript | Money/commission (D-2, D-3), order state machine, maker-checker rules (D-6), automatic-hold evidence policy (D-16), float thresholds (D-18), payments flag (D-17) |
| `packages/db` | node-postgres | Pool/transactions, RLS-scoped user queries, repositories (audit, approvals, idempotency, config), test helpers |
| `packages/schemas` | Zod 4 | Enums (9 order states, roles, hold triggers…), error envelope, Kenyan phone normalisation, API shapes |
| `packages/tokens` | TypeScript | Colours/type/spacing/radii verified against `design/mtaani.css` by tests; central font config; generated Tailwind theme |
| `packages/ui`, `packages/ui-web` | React Native / React + Tailwind | Primitives (Text, Button, Badge, RiskBadge, MoneyText, Card, Chip, Skeleton, StateMessage, icons) and admin components (Sidebar, Panel, KpiCard, Badge, RiskBadge, Money) |
| `packages/api-client` | openapi-fetch | Generated from `openapi/openapi.json`; CI fails if out of date |
| `supabase/` | Supabase CLI layout | Foundation migration + down script, pilot config seed, test shim for plain Postgres |
| `tools/region-benchmark` | supabase-js | Frankfurt vs Singapore measurement tool (D-20) |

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
| Local | Supabase local (Docker) or `scripts/test-db.sh` (Postgres 16 + Redis) | Sandbox | Available |
| CI | Postgres 16 + Redis service containers | None | `.github/workflows/ci.yml` |
| Benchmark | Two temporary Supabase projects (Frankfurt, Singapore), fake data | None | Approved (D-20); to run from Kenya |
| Staging | Non-production Supabase project | Daraja sandbox | After region decision |
| Production | Supabase in the chosen region | Live only after D-17 gate | **Not created** (D-13) |

## 11.6 Quality gates (CI)
Lint · typecheck (all 15 workspaces) · tests (tokens 39, schemas 11, domain 29, db 15, api 16, worker 3, benchmark 2) · OpenAPI and client in sync · Tailwind theme in sync with tokens · admin, API and worker production builds.
