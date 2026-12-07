# 8 · Implementation plan

Status: **Phase 0 built (2026-12-01).** Feature slices start one at a time, each only after its screens are designed and approved (D-19). Production money movement stays off until the D-17 gate. Architecture as built: `docs/architecture/SYSTEM_ARCHITECTURE.md`.

## 8.0 Gates

| Gate | State | Blocks |
|---|---|---|
| Outstanding decisions documented | Done (`docs/decisions/DECISION_REGISTER.md`, `docs/decisions/open-decisions.md`) | — |
| Phase 0 go-ahead | **Given** and Phase 0 built | — |
| Slice designs approved (D-19) | **Slice A designs ready for approval** (R23–R24, C42–C43, A22–A26, AP-11); open rules N-16…N-19 | each slice |
| Satoshi files (A-1…A-3) | Waiting; development fallback in use (D-21) | typography sign-off only |
| Region benchmark (D-20) + data-protection review (D-13) | Tool and runbook ready; needs Supabase access and a tester in Kenya (A-6) | production Supabase project; real personal data |
| **Escrow/licensing legal assessment (L-1) + Safaricom arrangements (S-1…S-5)** | Open — **launch-blocking** | production payments, payouts and refunds (sandbox only until then) |
| Business decisions per slice (B-*, N-*) | Partly open | the slice named against each |

## 8.0.2 Phase 0 — delivered
| Item | Where | Verified by |
|---|---|---|
| Monorepo, tooling, CI | root, `.github/workflows/ci.yml` | lint + typecheck + tests green locally |
| Design tokens + central font config | `packages/design-system` | 39 tests incl. every colour/radius vs `mtaani.css` |
| Shared schemas | `packages/validation` | 11 tests (Kenyan phone normalisation, states) |
| Business rules | `apps/api/src/modules/*` (was `packages/domain`) | 29 tests incl. property tests (commission), all state-machine pairs, maker-checker, D-16 evidence rules, D-18 thresholds, D-17 flag |
| Database foundations | `infrastructure/supabase/migrations`, `apps/api/src/database` + module repositories (was `packages/db`) | 15 tests against Postgres 16 (append-only + tamper detection, DB-level maker-checker, config immutability, idempotency, RLS per role, RLS on every table) |
| API foundations | `apps/api` | 16 Supertest tests (auth, MFA, RBAC, approvals over HTTP, idempotent replay, audit visibility, payments mode, log masking); production bundle smoke-tested |
| Worker | `apps/worker` | 3 tests incl. BullMQ against Redis and a guard that no job moves money |
| Admin shell | `apps/admin-web` | `next build` (29 routes); screenshot checked against A16 sidebar |
| Mobile shells | `apps/customer-mobile`, `apps/shop-mobile`, `apps/rider-mobile` | typecheck + `expo export --platform android` for all three |
| Typed API client | `packages/api-client` | generated; CI drift check |
| Region benchmark | `tools/region-benchmark`, `docs/operations/region-benchmark.md` | 2 tests; to be run from Kenya |

**Restructured** to the owner's layout after delivery (ADR 0001): rules moved from `packages/domain` into API modules, `packages/db` into the API's database layer + modules, `ui-web` into the admin's components; NativeWind adopted. 150 tests pass after the move.

**Not in Phase 0 (moved to Slice A):** Supabase Auth hooks (custom claims, Africa's Talking SMS), staff sign-in/TOTP UI, profile endpoints beyond `/v1/me`. `packages/types` (enums and shared types) and `packages/validation` (Zod schemas) are separate packages again (ADR 0001, ADR 0002).

## 8.0.1 Changes from the first plan
- Flat 8% commission with per-shop half-up rounding (D-2, D-3) in `packages/shared-utils/src/money.ts` and the escrow-release posting rule.
- Holds: generic `fund_holds`; automatic holds only on verified evidence of the five D-16 conditions, never on a score; no automatic release (D-5, D-16); approvals framework with escalation (D-6) moves into Phase 0 because every slice uses it.
- New admin screens built in the slices that own their workflows: A16 (Phase 0/A), A18 (A), A19 (B), A20 (D/G), A21 (D/G/H), A17 (H).
- Providers fixed: Africa's Talking (SMS), Daraja Paybill + B2C, Google Maps behind a `MapsProvider` port (D-9–D-11).
- Satoshi only; no fallback font without approval (D-12).

## 1.1 Inputs reviewed

| Source | What it gave us |
|---|---|
| `docs/product/Mtaani_Non_Technical_PRD.pdf` (v1.0, 11 pp.) | Behaviour: §2 order flow, §3 per-app capabilities, §4 order rules, §5 fraud & trust, §6 money, §7 support & roles, §8 launch, §9 measures, §10 open decisions, §11 MVP scope |
| `design/screens/` (104 frames) | Every screen: C01–C41, S01–S26, R01–R22, A01–A15 |
| `design/boards/` | Brand (Main), Components, States (X1), Journeys (J1), Navigation (N1), PRD audit (Z1) |
| `design/mtaani.css` | Tokens: greens `#06382A…#F1F8F4`, amber `#F5B700`, clay `#B4532A`, ink `#12201A/#34433C/#5B6A63`, line `#E3DFD4`, bg `#F7F5EF`; status ok/warn/err/info; risk scale low/med/high/crit; radii 8/12/16/24; type scale 30/24/20/16/15/13/12/11; buttons 52 px (rider 64, admin 40) |

## 1.2 Guiding decisions

1. **Express API is the only writer of business state.** Orders, claims, payments, ledger, settlements, refunds, risk decisions, role/config changes all go through `apps/api` (or `apps/worker`, which calls the same domain services). Clients get **no** INSERT/UPDATE/DELETE RLS policies on business tables.
2. **The database enforces the invariants that must never break**, not just the service layer: one active claim per item (partial unique index), balanced journal entries (deferred constraint trigger), append-only ledger and audit log (triggers + revoked privileges), unique M-Pesa receipt numbers, legal order-state transitions (transition table checked by trigger).
3. **Every money-moving or claim endpoint is idempotent** (`Idempotency-Key` header stored in `idempotency_keys` with request hash + response snapshot).
4. **All pilot numbers are configuration** (`config_values`, versioned, approval-gated, labelled `pilot · not final`). Prices are snapshotted onto the order at customer approval so later config edits never change a quoted total.
5. **No fake functionality.** Where a dependency is undecided (KYC vendor, SMS sender ID, B2B payouts), the feature is built against a port/interface with a real sandbox adapter, and the UI shows a truthful "not available yet" state — never a mocked success.

## 1.3 Realtime choice (decided, with reasons)

| Stream | Choice | Why |
|---|---|---|
| (a) Order status / timeline, quote arrivals, claim updates, notifications inbox | **Supabase Realtime, private Broadcast channels** fed by a DB trigger (`realtime.send`) on `order_events` insert | Emitted *in the same transaction* as the state change, so a client never sees an event for a rolled-back change. Authorisation via RLS on `realtime.messages` (topic `order:{id}` readable only by the order's customer, its allocated shops, its rider, and staff). Broadcast avoids the per-subscriber RLS cost of Postgres Changes. Clients treat events as *hints* and refetch from the API, so a missed event is harmless; polling fallback every 15 s on screens that need it; SMS for critical steps. |
| (b) Rider GPS (high frequency) | **Socket.IO on the API process with `@socket.io/redis-adapter`** | Server-side validation per ping (speed sanity, mock-location flag, accuracy), latest position in Redis `GEOADD` (used for job matching), fan-out to `order:{id}` / `ops:zone:{id}` rooms, and only a **sampled** write to Postgres (≤1 per 30 s per rider) for audit & fraud. Pushing every ping through Postgres WAL → Realtime would be the most expensive path for the least durable data. |
| Job offers to riders, new requests to shops | FCM high-priority data message **+** Socket.IO event if connected **+** SMS fallback if not acknowledged within N s (config) | Shops need a loud alert even when the app is backgrounded (S21 "Loud bell"); only the shop app registers a high-importance Android notification channel with custom sound. |

GPS throttling (rider app): send when moved ≥ 25 m or every 10 s while on a job, every 60 s while online-idle; batch and compress when on slow data (R03 "Slow data — map will update less often"); queue offline and flush on reconnect with original timestamps.

## 1.4 Monorepo structure

```
mtaa-duka/
├─ apps/
│  ├─ customer/        Expo + Expo Router + NativeWind · bundle ke.mtaani.customer
│  ├─ shop/            Expo · ke.mtaani.duka  · loud high-priority notification channel
│  ├─ rider/           Expo · ke.mtaani.rider · ONLY app with background location
│  ├─ admin/           Next.js App Router + Tailwind (Mtaani Ops)
│  ├─ api/             Express + Socket.IO · REST /v1, webhooks /webhooks/daraja/*
│  └─ worker/          BullMQ workers + schedulers (claims, offers, payments, settlements, risk, notifications, reports)
├─ packages/
│  ├─ tokens/          single source: colours, type, spacing, radii → tailwind preset + nativewind preset + TS constants
│  ├─ ui/              React Native components (Button, Input, PhoneInput, OtpInput, Chip, Badge, RiskBadge, Card, BottomSheet, Toast, Skeleton, EmptyState, ErrorState, MoneyText, Timer, StepTimeline, TabBar…)
│  ├─ ui-web/          admin components (Sidebar, TopBar, DataTable, KpiCard, Panel, Tabs, RiskBadge, ApprovalDialog…)
│  ├─ schemas/         Zod schemas (request/response/event payloads) — used by API validation, clients and OpenAPI generation
│  ├─ types/           domain enums & types inferred from schemas (OrderStatus, ReasonCode, RiskLevel, StaffRole…)
│  ├─ api-client/      typed client generated from openapi.yaml (openapi-typescript + thin fetch wrapper) + React Query hooks
│  ├─ domain/          pure, framework-free logic shared by api & worker: state machine, fee calculator, ledger posting rules, list parser, risk rule evaluators
│  ├─ i18n/            en + sw message catalogues (Kiswahili toggle exists in designs)
│  └─ config/          eslint, tsconfig bases, prettier, vitest preset
├─ supabase/
│  ├─ migrations/      versioned SQL (Supabase CLI), each with a matching down script in migrations/down/
│  ├─ seed/            dev-only seed (clearly fake people, Kileleshwa pilot config labelled "pilot")
│  ├─ policies/        RLS policy tests (pgTAP)
│  └─ functions/       auth hooks only (custom access-token claims, send-SMS hook)
├─ e2e/                Playwright (admin), Maestro flows (mobile)
├─ design/  docs/  apps/api/openapi/openapi.json
├─ turbo.json  package.json (npm workspaces)
```

Three independent Expo apps, each with its own `app.config.ts`, icon/splash (customer green, Duka amber, Rider ink — per brand board), EAS profiles (`development`, `preview`, `production`), permissions and store listing. Customer: foreground location only, camera (refund photo). Shop: camera (documents), notifications (high importance channel, custom sound). Rider: background location (`ACCESS_BACKGROUND_LOCATION` + foreground service), camera.

## 1.5 Where each PRD/business rule is enforced

| # | Rule | DB constraint / trigger | API service | Worker | RLS |
|---|---|---|---|---|---|
| 1 | Free-text list → lines; categories per neighbourhood | `neighbourhood_categories.enabled` | `ListParser` (`apps/api/src/modules/requests`, shared with the app via `packages/shared-utils` so it also runs offline), `OrderService.create` validates categories enabled | — | categories/common items readable by anyone |
| 2 | Coverage / waitlist | PostGIS `ST_Covers(boundary, point)` in `coverage_check()` SQL fn | `CoverageService` | notify waitlist when zone goes live | — |
| 3 | Matching: category, open, online, radius | — | `MatchingService` (PostGIS `ST_DWithin`, opening hours in Africa/Nairobi, `shop_presence`) | `requests.fanout` job | — |
| 4 | First shop to claim wins; expiry → re-offer | **partial unique index** `item_claims(order_item_id) WHERE status IN ('held','quoted','pending_customer','accepted')` + `SELECT … FOR UPDATE` on `order_items` | `ClaimService.claim` (one tx, per-item result) | `claims.expire` delayed job (jobId = claim id) + `claims.sweep` cron backstop every 30 s | shops cannot read other shops' claims |
| 5 | Substitutes/price changes need approval | CHECK: substitute claim can't be `accepted` without `customer_decision_at` | `ApprovalService` builds totals only from customer-accepted claims | — | — |
| 6 | Accept/remove/cancel before payment free | transition table | `OrderService.removeItem/cancel` | — | — |
| 7 | Parent order + per-shop allocation | `shop_allocations UNIQUE(order_id, shop_id)`; `allocation_lines` | `AllocationService` | — | shop sees only own allocation |
| 8 | 9 states, reason + next step | `order_status_transitions` table + trigger rejecting illegal transitions; CHECK reason_code NOT NULL when status in (cancelled, under_review) | `order-state-machine.ts` (orders module) | timeouts drive transitions | customer reads own order status |
| 9 | Paid only on verified callback/query | `mpesa_transactions.receipt_number UNIQUE`; `payments.status='verified'` requires receipt, amount = intent amount, phone match | `PaymentService.handleStkCallback` (idempotent), mismatch → `under_review` | `payments.query` at +45 s/+2 m/+5 m, `payments.reconcile` daily | none (no client writes) |
| 10 | Escrow until delivery code (4 digits, 3 tries, near pin) | `delivery_code_hash`, `delivery_code_attempts <= 3` CHECK | `DeliveryService.verifyCode` (hash compare, distance to drop pin) | — | customer can read own code via API only |
| 11 | Collection proof: pickup code, count, bag label | `pickups` requires both `shop_confirmed_at` and `rider_confirmed_at` | `PickupService` | — | — |
| 12 | Double-entry ledger, append-only | deferred trigger SUM(lines)=0; UPDATE/DELETE blocked; `reverses_entry_id` for corrections | `LedgerService.post(rule, refs)` — only posting rules in the ledger module | — | staff read via API only |
| 13 | Settlements + payout safety | `fund_holds` (no auto-release), `float_transfers`, `b2c_balance_snapshots`, `payouts.originator_id UNIQUE` | `SettlementService.checkEligibility` | `settlements.run` (cron 21:00/22:00 EAT, config), `payouts.result`, `payouts.retry` | payee reads own payouts |
| 14 | Refunds per item, evidence, contest, staff decide | `refund_lines` ≤ supplied qty | `RefundService` | `refunds.disburse` (B2C) | customer/shop read own |
| 15 | Risk rules, human-only decisions, explain, cases, 2nd approver, appeal | `case_decisions` CHECK approver2 ≠ approver1 for severe outcomes | `RiskService`, `CaseService` | `risk.evaluate` on domain events, `risk.batch` hourly | — |
| 16 | Support cases | ref sequence `SUP-`/`DSP-` | `SupportService` | SLA timers | requester reads own |
| 17 | Staff roles, permission matrix, 2nd approver, audit | `approval_requests` CHECK decided_by ≠ requested_by; `audit_log` append-only | `rbac` middleware + `requireApproval()` | — | staff-only tables have no client policies |
| 18 | Onboarding verification | per-document status enum + reason | `VerificationService` | doc expiry reminders | own application readable |
| 19 | Pilot values as config | `config_values` versioned; publish requires approval | `ConfigService.get(key, scope, at)` | — | read-only public subset |

## 1.6 Phases and milestones

Each slice is "done" only when: endpoints exist in `openapi.yaml`, Zod-validated, covered by Supertest; DB constraints + RLS tested; screens wired to the real API with loading/empty/error/success states from the designs; security checklist (§1.7) passed; docs updated.

### Phase 0 — Foundations (no user-visible features)
- Monorepo, tooling, CI (lint, typecheck, unit, integration with Supabase local, RLS pgTAP).
- `packages/design-system` from `mtaani.css`; base `packages/design-system/src/native` primitives + Storybook-style gallery screen per app; Satoshi bundled from the owner-supplied files (D-12; no substitute font).
- API skeleton: request IDs, pino logging with PII masking (phones → `+254 7•• ••• 678`), central error handler with stable codes, Zod middleware, rate limiting (Redis), idempotency middleware, audit middleware, RBAC middleware, health/readiness.
- BullMQ setup (queues, dead-letter, Bull Board behind staff auth), cron schedulers.
- `config_values` + seeding of pilot values; `audit_log` (hash chain, filter indexes); `approval_requests` with maker-checker CHECK, role routing and the `approvals.escalate` job; generic `requireApproval(action)` helper used by every later slice.
- OpenAPI skeleton + client generation in CI (drift check).
**Acceptance:** CI green; a request with a phone number in the body is logged masked; an UPDATE on `audit_log` fails; an approval decided by its requester is refused by the DB; error responses match `{ error: { code, message, requestId } }`.

### Slice A — Auth & profiles (all roles)
Customer/shop/rider: phone + 6-digit SMS OTP (C03–C04) via Supabase Auth + send-SMS hook to the chosen provider; 3 wrong codes → 10-min cool-down; voice fallback if provider supports it. Staff: email + password + mandatory TOTP (A01) using Supabase MFA (AAL2 required by API for all `/v1/admin`), 5 failures/IP → 15-min block, 30-min idle session. Custom access-token hook adds `app_roles`, `staff_role`, `shop_ids`.
Screens: C01–C05, C38 (profile parts), S01 (entry), R01, A01, A15 (staff list/invite), **A16** (approvals inbox shell), **A18** (audit log with all filters). SMS via Africa's Talking send-SMS hook.
**Acceptance:** OTP lockout after 3 bad codes verified by test; staff without TOTP cannot reach any admin endpoint; role claims in JWT match DB; consent to Terms/Privacy recorded with version (C03).

### Slice B — Shop onboarding + admin verification (+ rider onboarding docs)
S02–S03, R02, A04, **A19** (rider verification), A06 (documents tab), A07 (documents panel). Private storage with signed upload URLs; per-document status (`pending/approved/rejected/expired/needs_resubmission`) with reason; automated checks run only where a real provider is configured, otherwise shown as "check not available". Reject requires reason + 2nd reviewer. Coverage: shop pin must be in a live zone to receive requests.
**Acceptance:** a shop cannot go online until approved; a rider cannot be approved while any required document is not approved (A19); rejection without second reviewer is refused (409 `APPROVAL_REQUIRED`); documents unreadable by any non-verification role (RLS + storage policy tests).

### Slice C — Request → claim/quote → customer approval
C06–C17, C29–C32 (non-payment parts), C39–C41, S04–S10, S25–S26, A13 (zones/categories/common items), A03 (read). List parser, coverage check + waitlist, fan-out, claim with hold timer, pricing, substitutes, quote validity, request window, early review, remove items, cancel, approval snapshot with fees from config.
**Acceptance:** 50 concurrent shops claiming the same item → exactly one success, the rest get `ITEM_ALREADY_CLAIMED` (integration test against real Postgres); expired holds re-offered within 30 s even if the delayed job is lost; illegal transitions rejected by DB trigger; totals in C16 equal `FeeCalculator` output from the config snapshot.

### Slice D — M-Pesa payment + ledger
C18–C22, A08 (transactions tab, order money record), **A20** (reconciliation part), **A21** (integrity holds). STK Push, callback, STK Query, reconcile, mismatch handling, duplicates, timeouts, user cancel (1032), insufficient funds (1), payment window; ledger posting for payment received; escrow balance.
**Acceptance:** replaying the same callback 10× posts one journal entry; callback with wrong amount → order `under_review`, alert `amount_mismatch`, nothing paid; duplicate receipt → alert `duplicate_reference`; lost callback recovered by query job; amount mismatch creates an integrity hold that only an approved request can resolve; commission per shop equals `roundHalfUpKsh(subtotal × 8%)` for every shop in property tests; every journal entry balances (property test over random flows); Daraja sandbox end-to-end run documented.

### Slice E — Rider assignment, collection, GPS, delivery code
R03–R16, R21–R22, S11–S14, C23–C27, A03 (live map), A07. Job creation on payment, route ordering, offers with 30 s TTL, accept/skip, reassignment, no-rider timeout → cancel + refund, pickup code + bag label + count, sold-out after payment (C25/S11), arrival geofence, delivery code (3 attempts, distance check), failed delivery, escrow release postings.
**Acceptance:** offer timeout and reassignment tested with fake timers; code entered 4th time → locked + support alert; code entered > threshold from pin → rejected + `delivery_far_from_pin` signal; on success, ledger shows shop/rider payables exactly as A08's money record.

### Slice F — Refunds, support cases, disputes
C33–C35, C37, S15, A09, A05 (account help, restrictions), A08 (refund approvals). Per-item refund with reason/photo, shop agree/contest (→ dispute), staff decision with liability (shop/Mtaani/partial), limits per role (A15), B2C refund disbursement through ledger.
**Acceptance:** refund above the agent's limit requires Finance approval; shop-liable refund reduces next payout via ledger, never by editing past entries; every case has ref, owner, status, evidence, outcome.

### Slice G — Settlements + payout safety
S16–S19, S23–S24, R17–R18, A08 (settlements, eligibility), A06 (payout change), **A20** (B2C balance monitoring, low-balance alerts, float top-up with second approver), **A21** (holds and release requests). Daily batches, eligibility checks, minimum payout, B2C result/timeout handling, retries, payout-number change → owner OTP + pause + staff confirmation, "I didn't make this change".
**Acceptance:** payee with open dispute/risk review/unverified destination is skipped with reason; amount paid always equals ledger payable; B2C result replay is idempotent; a destination change 19 min before payout pauses that payout (PRD §5 ex. 3); **no code path releases a hold without an approved request (test asserts no scheduled job touches `fund_holds.status`)**; a settlement batch is held when the Daraja balance differs from the ledger.

### Slice H — Fraud rules, alerts, cases
A10–A12, **A17** (cases list), C37, A05/A06/A07 risk badges. Rules engine (versioned rules with thresholds in config), signals R-01…R-12 (`docs/fraud/FRAUD_AND_RISK.md` §7.2), alert levels + score + reasons, triage, cases with evidence/timeline/notes/assignment/escalation, decision with 2nd approver for suspend/ban, user explanation, appeal, staff-action monitoring.
**Acceptance:** each signal has a unit test with a fixture that fires and one that doesn't; no code path restricts an account or holds money without a human decision, except automatic holds that pass `evaluateAutoHold` on verified D-16 evidence; a High alert or score alone never creates a hold (test); every decision visible in audit log.

### Slice I — Reports & pilot scorecard
A02, A14, S16, R17 aggregates. Materialised views refreshed by worker; scheduled reports (email/PDF/CSV); PRD §9 scorecard.
**Acceptance:** every scorecard number traceable to a SQL definition documented in `docs/metrics.md`; exports masked by role.

### Cross-cutting, scheduled into the slices above
Notifications (FCM + SMS fallback + in-app inbox: C36, S22) from Slice C onward · KDPA (consent, export, deletion: C38) in Slice A + F · Kiswahili catalogue · Offline list (C41) in Slice C · Data-saver mode (C38) in Slice C.

## 1.7 Security review checklist (run per slice)
OWASP API Top 10 (BOLA on every `:id` route — ownership checked in service *and* RLS; broken auth; property-level authz via response Zod schemas per role; resource consumption limits; function-level authz via RBAC middleware; sensitive business flows rate-limited (OTP, STK, claims, code entry); SSRF none expected; misconfiguration; inventory = openapi.yaml; unsafe consumption of Daraja). Daraja callbacks: secret path token per environment, Safaricom IP allowlist, schema validation, never trust callback alone for amount (match against our intent), respond 200 quickly and process via queue. Secrets in the host's secret manager, never in the repo; Daraja security credential generated per environment. Storage: private buckets, signed URLs ≤ 5 min, MIME/size limits, EXIF stripping on delivery/refund photos.

## 1.8 Testing strategy
Unit (Vitest) for `packages/shared-utils` and each API module's `__tests__`; integration (Vitest + Supertest + Supabase local Postgres) for every endpoint; pgTAP for RLS and constraints; required suites: **claim race**, **state machine (all legal/illegal pairs)**, **ledger balancing (property-based)**, **Daraja callback idempotency & mismatch**, **payout eligibility**, **RLS policies per role**. Playwright for admin critical paths (login+TOTP, verification decision, refund approval, case decision with 2nd approver). Maestro for mobile critical paths (customer order→pay in sandbox, shop claim→quote, rider accept→deliver).

## 1.9 Documentation deliverables
`docs/setup.md` (npm, Supabase CLI local, Redis, env vars), `docs/env.md` (every variable, which app, secret or not), `docs/daraja-sandbox.md`, `docs/eas.md` (three apps × three profiles), `docs/deploy.md`, `docs/metrics.md`, `docs/runbooks/` (failed payouts, callback outage, stuck orders).
