# Production-readiness assessment — all five applications

**Date:** 2026-12-07 · **Commit inspected:** `0914cb9` (= default branch after PR #1) · **Scope:** `customer/`, `shop/`,
`rider/`, `admin/`, `backend/`, plus `supabase/`, `shared/`, CI/CD and docs, measured against the owner's
"production-ready development and release requirements" brief (2026-12-07).

**Statuses:** Complete · In progress · Missing · Failing · Blocked by external decision (IDs refer to
[DECISION_REGISTER](../DECISION_REGISTER.md) and [open decisions](../open-decisions.md)).

## 1. Summary

**No application is production-ready, and none should be submitted to a store or opened to real users yet.**
The foundations are real and tested: repository structure, CI/CD per application, security baseline, identity and
staff access (Slice A), approvals and audit. Everything that makes Mtaani a marketplace — requests, quotes,
orders, dispatch, payments, ledger, settlements, refunds, fraud cases — is **not built**: it is designed (most
screens), specified (database and API requirements) and partly encoded as tested pure rules, but has no tables, no
endpoints and no screens yet.

| Measure | Built | Specified | Share |
|---|---|---|---|
| Designed screens implemented (C 45, S 26, R 24, A 29 rows in the screen register) | 20 built, 28 navigation shells | 124 | 16 % built |
| Screens still to be designed (CP/SP/RP/AP) | — | 51 pending (47 not designed, 4 awaiting approval) | — |
| API endpoints | 22 (identity, staff, approvals, audit, payments mode, health) | ≈ 130 in `api-requirements.md` | 17 % |
| Database tables | 8 (`profiles`, `user_roles`, `staff_members`, `consents`, `config_values`, `approval_requests`, `audit_log`, `idempotency_keys`) | ≈ 70 in `database-requirements.md` | 11 % |
| Automated tests | 213 passing (backend 88, shared 105, mobile 17, admin 2, CI scripts 9 — counts per suite in `TESTING_STRATEGY.md`) | journeys 1–14 and 14 failure scenarios in the brief | 0 of 28 journeys covered end-to-end |

Locally, lint, typecheck, all 213 tests, workflow checks, container builds and mobile exports passed
(2026-12-07). **Correction (same day, see §9):** the CI workflows on GitHub had been **Failing** since PR #1, which the
local run didn't show. They are fixed on the P0 branch.

## 2. Readiness per application (brief §12)

| Criterion | customer | shop | rider | admin | backend |
|---|---|---|---|---|---|
| Functionality complete | In progress (sign-in, profile, phone change, location permission) | In progress (sign-in only) | In progress (sign-in only) | In progress (staff sign-in, MFA, invites, approvals, audit, staff) | In progress (identity, staff, approvals, audit, health; rules as pure modules) |
| UI matches approved designs | In progress (built screens follow frames; C42–C43 approval to record) | In progress | In progress (R23–R24 awaiting approval) | In progress (A16 layouts below 1440 px awaiting approval) | n/a |
| Backend integration | In progress (`/v1/me*`) | In progress | In progress | In progress | — |
| Database permissions tested | In progress (RLS tested for the 8 tables) | ← | ← | ← | In progress |
| Security checks pass | In progress (see §4) | ← | ← | ← | In progress |
| Automated tests pass | Complete for what exists (11) | Complete for what exists (3) | Complete for what exists (3) | Complete for what exists (2 unit + Playwright smoke) | Complete for what exists (88) |
| Critical journeys pass | Missing | Missing | Missing | Missing | Missing |
| Performance evaluated | Missing | Missing | Missing | Missing | Missing (no load tests) |
| Error handling complete | In progress (states for built screens; C39–C41 not built) | In progress | In progress | In progress | Complete for built endpoints (error envelope, request ids) |
| Environment configuration | Complete (per-env ids, EAS profiles) | Complete | Complete | Complete (runtime server config) | Complete (validated env, separate worker config) |
| Environments exist | Blocked by external decision (A-9, A-10, A-11, D-13) | ← | ← | ← | ← |
| Deployment documented | Complete | Complete | Complete | Complete | Complete |
| Monitoring configured | Missing (mobile Sentry deferred) | Missing | Missing | In progress (Sentry wired, no org yet: A-11) | In progress (Sentry, heartbeat; no org yet: A-11) |
| Privacy and legal | Blocked by external decision (B-14, B-18, L-2, L-3, L-5) | ← | ← | ← | ← |
| Store submission | Missing; artwork blocked (A-5), accounts blocked (A-9), legal texts blocked (B-18) | ← | ← | n/a | n/a |

## 3. Functional coverage against the brief (§2, §4, §5)

### Customer (brief §2)
| Feature | Status | Notes |
|---|---|---|
| Registration and login | Complete | Phone OTP via Supabase Auth, wrong-code lock, change number (C42–C43) |
| Location and service-area verification | In progress | Foreground permission built (C05); service areas, coverage check and C06 missing; pilot boundary blocked by B-1/A-8 |
| Categories, natural-language request, distribution to nearby shops | Missing | Slice C; list parser rule-based (T-14); rules B-2, B-5, B-19, B-21 to confirm |
| Quotations, availability, combined review, substitution approval | Missing | Slice C (C11–C16); state machine exists as a tested pure module |
| M-Pesa payment | Missing; real money **blocked by external decision** (D-17, L-1) | Slice D, sandbox only; CP-5, CP-6 not designed |
| Tracking, history | Missing | Slice E; C29 is a shell |
| Refund and cancellation requests | Missing; policy blocked (B-6) | Slice F |
| Notifications | Missing | FCM needs Firebase project (A-9) |
| Support | Missing; channels blocked (B-17) | C33 is a shell |
| Profile | Complete for slice A | Some rows honestly marked "Soon" |
| Account deletion | Missing — **store-blocking**; retention rules blocked (B-14); screen CP-13 not designed | |
| Loading/empty/offline/error/permission/success states | In progress | Built screens handle them; C39–C41 state screens not built; N-10 (component-library states) open |

### Shop (brief §2)
| Feature | Status |
|---|---|
| Sign-in | Complete |
| Registration and verification, profile | Missing (Slice B; SP-1, SP-2, SP-8 not designed; documents B-13) |
| Staff accounts and permissions | Missing (SP-7 not designed) |
| Requests, availability, quotations, acceptance, preparation, substitutions | Missing (Slices C, E) |
| Collection handover | Missing (proof rules B-10) |
| Earnings and settlement history | Missing (Slice G; N-5) |
| Notifications ("loud bell") | Missing (sound A-4, Firebase A-9) |
| Support and disputes | Missing (Slice F; B-17) |
| Account deletion / close account | Missing (SP-6 not designed; B-14) |

### Rider (brief §2)
| Feature | Status |
|---|---|
| Sign-in | Complete (rider styling R23–R24 awaiting approval) |
| Registration, identity verification, approval | Missing (Slice B; documents B-13; KYC vendor T-7 = manual for pilot) |
| Availability, assignment accept/reject, collection, multi-shop, navigation | Missing (Slice E; routing B-15; Maps T-16/A-9) |
| Controlled customer contact | Missing; masked calls **blocked by external decision** (T-6) |
| Proof of collection and delivery | Missing (B-10) |
| Earnings and payouts | Missing; real payouts blocked (D-17, B-7, B-8) |
| Incident reporting / SOS | Missing (B-16; RP-10 not designed) |
| Background location disclosure | Missing (RP-11 not designed) — **Play-blocking** while background location is declared |

### Admin
| Area | Status |
|---|---|
| Staff sign-in with TOTP (AAL2), invites, password reset, sessions, MFA reset with second approver | Complete |
| Approvals inbox (maker-checker), audit log, staff list | Complete |
| Overview, orders, verification, money, platform settings, support, people, customers, riders, coverage, reports, risk | Missing (18 navigation shells; AP-1, AP-2, AP-4…AP-10 not designed) |
| Role-filtered navigation | In progress (from `@mtaani/permissions`; matrix to confirm, B-11/N-20) |

### Backend modules (brief §4)
| Module | Status |
|---|---|
| Authentication, authorisation (JWT verification, RBAC, AAL2 for staff, rate limits) | Complete for slice A |
| Administration, approvals (maker-checker), audit logging, staff | Complete |
| Payments | In progress: mode endpoint and `payments.mode` flag only; Daraja client, STK, callbacks missing |
| Order orchestration | In progress: state machine as tested pure module; no tables or endpoints |
| Financial ledger | In progress: commission calculation only; double-entry tables and posting missing |
| Settlements | In progress: float threshold service only |
| Fraud detection | In progress: auto-hold evidence policy only (D-16) |
| Customers, shops, riders, shop verification, service areas, requests, distribution, item allocation, multi-shop fulfilment, dispatch, tracking, refunds, disputes, notifications | Missing |
| Background jobs | In progress: approval escalation only |

### Financial integrity (brief §5)
| Control | Status |
|---|---|
| Server-side M-Pesa verification, callback verification, duplicate protection | Missing (Slice D) |
| Idempotent processing | In progress: `Idempotency-Key` store and middleware built and tested; no payment endpoint uses it yet |
| Double-entry ledger, immutable records | In progress: append-only and tamper-evident `audit_log` built and tested; ledger tables missing |
| Refunds, settlements, reconciliation, failed transactions | Missing (Slices D, F, G) |
| Maker-checker for sensitive finance | In progress: generic approvals built; finance executors with their slices; approvers A-7, N-2, N-15 |
| Real-money collection, holding, payouts | **Blocked by external decision** (D-17, L-1, Safaricom) — correctly off: `payments.mode = sandbox`, enforced in the database |

## 4. Security findings

| # | Finding | Severity | Status | Action |
|---|---|---|---|---|
| S-1 | No dependency vulnerability scanning, static analysis (CodeQL/Semgrep), secret scanning or container scanning in CI (brief §6) | High (process) | Missing | **Done in P0** (§9) |
| S-2 | `pnpm audit`: 1 high (`ws` < 8.23 via `socket.io-client`), 9 moderate, 1 low. All in dev/test tooling (jest, tsup's esbuild, socket.io-client used only by backend tests); the production server's `engine.io` uses patched `ws` 8.23.1 | Low for production | Complete (one moderate dev-only advisory accepted, §9) | Override `ws`, `glob`, `minimatch` to patched versions; gate on production deps |
| S-3 | Mobile apps declare permissions with no feature yet: `CAMERA` in all three; rider `ACCESS_BACKGROUND_LOCATION` + foreground service; shop depends on `expo-location` without using it. Store reviewers reject unused or unexplained sensitive permissions (brief §3) | High (store) | Complete (P0, §9) | Remove until the feature that needs it ships; add background-location disclosure RP-11 with Slice E |
| S-4 | No account deletion in any app (store requirement on both stores) | High (store) | Missing; blocked by B-14 | Design CP-13/SP-6/RP equivalent; build request-deletion flow that keeps financial records as the law requires |
| S-5 | Backups and restore never exercised; backup location unknown | Medium | Blocked by external decision (D-13 no project) | Restore drill on staging before launch (already in SECURITY_REQUIREMENTS) |
| S-6 | No automated security tests beyond authz/RLS/idempotency suites (e.g. header checks, rate-limit abuse, OWASP ZAP baseline against staging) | Medium | In progress | Add ZAP baseline on staging deploys, header assertions |
| S-7 | Mobile error monitoring absent (`@sentry/react-native` deferred) | Medium | Missing | Add with the first store build |
| S-8 | Supabase Storage not configured (documents, proofs, refund photos) — bucket policies will need RLS tests | Medium | Missing | Private buckets, signed URLs, tests, with Slice B |
| — | Verified in place: strict TypeScript (+ `noUncheckedIndexedAccess`); helmet headers and nonce CSP; rate limiting; Zod validation of endpoint inputs; SQL values always parameterised (the only interpolated fragments are column lists and clauses fixed in code); RLS on every table with tests; append-only audit log with tamper detection; admin MFA (AAL2); server actions (Next.js origin check) for admin mutations; no service-role key or payment secrets in any client (lint rule + bundle scan in CI); separate, smaller worker configuration | — | Complete | — |

## 5. Architecture findings

| # | Finding | Action |
|---|---|---|
| AR-1 | Modular monolith is in place (modules with routes · controller · service · repository · policy); boundaries enforced by lint. Sound base for extraction later | Keep |
| AR-2 | Several business rules exist only as pure functions (state machine, commission, auto-hold, float) without persistence — risk of the DB and code diverging when tables arrive | Each slice adds tables + DB invariants (triggers/constraints) and wires the existing pure module, with tests on both sides |
| AR-3 | Only 1 background job; queue topology for offers, timeouts, payments, settlements not built | Add per slice; keep jobs free of HTTP code (lint) |
| AR-4 | No pagination convention yet beyond the audit endpoint | **Done in P0**: `common/utils/pagination.ts`, applied to the approvals inbox (§9) |
| AR-5 | No outbound timeout/retry policy module for integrations (Daraja, SMS, Maps) | **Done in P0**: `integrations/http`, used by SMS and Supabase Auth admin (§9) |
| AR-6 | `APP_STORE_RELEASE_GUIDE.md` and `GOOGLE_PLAY_RELEASE_GUIDE.md` required by the brief do not exist | **Done in P0**: `docs/operations/{APP_STORE,GOOGLE_PLAY}_RELEASE_GUIDE.md` (§9) |
| AR-7 | The brief's phases 0–8 and the existing slices A–I describe the same work in different units | Map below (§7); keep slice IDs in tickets, report by phase |

## 6. Missing tests (brief §8)

| Area | Missing |
|---|---|
| Mobile | Navigation tests, API integration against a staging backend, payment sandbox, offline/network failure, Android device runs (Maestro in CI on an emulator), iOS device runs |
| Admin | Component tests for most pages (only 2 unit tests), role/permission page tests, form validation, financial approval workflow, E2E beyond smoke |
| Backend | Payment callback, duplicate callback, delayed callback, fraud workflow, ledger balance (property tests), load tests (k6) |
| Journeys | All 14 critical journeys and all 14 failure scenarios — none can exist until Slices B–G are built; each slice adds its own as an API-level journey test plus a Maestro flow |

## 7. Prioritised implementation plan

Phase numbers are the brief's; slices are the existing plan's. Each slice starts only when its screens are designed
and approved (D-19), its blocking decisions are answered (D-15), and the previous slice's tests pass.

| Priority | Work | Phase / slice | Needs from the owner |
|---|---|---|---|
| **P0 — now, no new features** | S-3 remove unneeded permissions; S-1 + S-2 security scanning in CI and patched dev dependencies; AR-6 store release guides; AR-4 pagination helper; AR-5 integration HTTP policy; record approvals of C42–C43, R23–R24, A16-1024/390 | 0 → 1 | Approve the four awaiting designs |
| **P1 — finish Phase 1** | Account deletion and data export (CP-13 and shop/rider equivalents), Terms/Privacy screens (CP-14), service-area check + C06 (with B-1), update-required screens (CP-17/SP-10/RP-12) | 1 / A | B-14, B-18, A-8 (texts, retention, boundary); designs CP-13, CP-14, CP-17, SP-10, RP-12 |
| **P2** | Shop and rider onboarding, verification, staff permissions, Storage buckets, admin verification queue | 2 / B | B-13, T-7; designs SP-1, SP-2, SP-7, SP-8, RP-2, AP-1 |
| **P3** | Requests → distribution → claims/quotes → combined review → approval; notifications; catalogue | 2–3 / C | B-1, B-2, B-3, B-5, B-19, B-20, B-21, A-4, A-9; designs CP-1…CP-3, SP-9, AP-2, AP-8, AP-10 |
| **P4** | M-Pesa **sandbox** STK, callback verification, idempotency, ledger tables and posting, reconciliation | 5 / D | B-9, L-4, Daraja sandbox org (T-12); designs CP-5, CP-6, CP-15 |
| **P5** | Rider dispatch, multi-shop collection, GPS, proofs, delivery, failed delivery | 4 / E | B-10, B-15, T-6, T-16; designs CP-8, CP-9, SP-3, SP-4, RP-3…RP-7, RP-11, AP-7 |
| **P6** | Refunds, support cases, disputes, SOS | 5–6 / F | B-6, B-16, B-17; designs CP-7, CP-10, RP-10, AP-9 |
| **P7** | Settlements and payout safety (sandbox), float | 5 / G | B-7, B-8, N-2, N-4, N-5, N-15, A-7; designs RP-8, SP-6, AP-6 |
| **P8** | Fraud rules, alerts, cases, holds, appeals; reports | 6 / H, I | N-1, N-3, N-9; designs CP-11, CP-12, SP-5, RP-9, AP-4, AP-5 |
| **P9** | Load tests, security tests (ZAP), restore drill, mobile Sentry, device test matrix, all 28 journey tests green | 7 | — |
| **P10** | Staging environments, UAT, store listings, demo accounts, submission | 8 | A-5, A-9, A-10, A-11, D-13/T-2 region, L-1…L-5; **real money only after D-17** |

## 8. What the owner can unblock first

1. **Accounts and domain** (A-9, A-10, A-11): without them there is no staging, no store build and no monitoring.
2. **Legal texts and retention** (B-18, B-14, L-2, L-5): account deletion, privacy policy and store privacy
   declarations depend on them; every store submission is blocked until they exist.
3. **Pilot rules for Slice C** (B-1, B-2, B-3, B-5, B-19, B-21) and the Slice B/C designs.
4. **App artwork** (A-5) and font files (A-1…A-3).
5. **Regulatory and Safaricom route** (L-1, D-17): payments stay sandbox-only until this is approved; the plan does
   not depend on it until production launch.

## 9. P0 progress (2026-12-07, branch `claude/dreamy-fermat-jd5pe2`)

| Item | Result | Status |
|---|---|---|
| S-3 permissions | Customer keeps only foreground coarse/fine location (+ iOS when-in-use and temporary full accuracy). Shop and rider request **no** sensitive permissions. Background location, camera, storage and overlay permissions are blocked in every manifest; tests in `{customer,shop,rider}/tests/permissions.test.ts` | Complete |
| S-1 scanning | `security.yml`: `pnpm audit` (prod: any severity; all: high+), CodeQL `security-extended`, gitleaks on full history; Trivy blocks fixable HIGH/CRITICAL in images before deploy; Dependabot for npm, Actions and Docker. GitHub secret scanning and push protection were already on. | Complete |
| S-2 dependencies | Major-pinned overrides for `ws`, `esbuild`, `glob`, `minimatch`. Production audit clean. One moderate advisory left: `glob` 7 inside Jest's coverage tooling (dev only, accepted). | Complete |
| Images | Backend and admin run stages drop npm/corepack/yarn and apply OS security updates; backend image ships production dependencies only (560 → 505 MB) | Complete |
| CI on GitHub | Was failing since PR #1: workflows assumed `origin/main`, mobile verify had no database, and GitGuardian flagged the CI Postgres password. Workflows now use the default branch name; CI Postgres uses trust auth with no password | Complete (re-verify on the PR) |
| AR-4 pagination | Keyset cursor helper; **bug fixed**: the approvals inbox showed at most 50 requests with no next page and filtered by action *after* the limit, so checkers could miss pending requests (maker-checker). Now `nextCursor` and an SQL filter; paging UI waits for design A16 | Complete (API) |
| AR-5 HTTP policy | Timeouts, retries with full jitter only where repeating is safe (idempotent methods, 429), per-provider circuit breaker | Complete |
| AR-6 store guides | Both guides written with per-app status; Google Play: target API 36 met by SDK 58 defaults; Apple: Xcode 26 / iOS 26 SDK since 28 Apr 2026, iOS pipeline not built | Complete |
| Dev gallery | `app/dev.tsx` (illustrative values) redirected home in production builds of all three apps | Complete |
| Design approvals C42–C43, R23–R24, A16-1024/390 | Not recorded: awaiting the owner | Blocked by external decision |

### New findings

| # | Finding | Severity | Status | Action (owner) |
|---|---|---|---|---|
| G-1 | The repository is **public**: business, legal and regulatory documents are readable by anyone | High (business) | Blocked by external decision | Decide visibility. Going private loses free CodeQL (needs GitHub Advanced Security) |
| G-2 | The default branch is `claude/eloquent-hypatia-lfokax`; there is no `main`, so deploy workflows (`push: branches: [main]`) never run after a merge | High (release) | Blocked by external decision | Rename the default branch to `main` (Settings → Branches) |
| G-3 | GitGuardian incidents for the old CI Postgres password remain on past commits (a throwaway test password, never a real credential) | Low | Blocked by external decision | Mark them as false positives / test credentials in GitGuardian |

## 10. P1 status (2026-12-07, branch `claude/dreamy-fermat-jd5pe2`)

Built on the owner's "P1 blocker decisions" and "pilot location decision" (register §0.8). **Every feature is
implemented and tested. P1 is complete except for the four external approvals (X-1…X-4) and the design approvals**;
until those arrive the system runs safely as listed.

| Item | Built and tested | Tests | Status |
|---|---|---|---|
| Service areas (B-1, A-8, P-1, P-2) | Nairobi seeded as pilot city; neighbourhood polygons with validation (closed, not self-intersecting, ≤ 5,000 points, valid coordinates, no overlap with active areas); create/edit/activate (maker-checker)/deactivate; per-area fees, hours, pause; coverage check; waitlist with SMS when an area opens; admin `/neighbourhoods` | `backend/test/p1.test.ts`, `shared/utils/test/geo.test.ts` (incl. property tests), `admin/tests/service-areas.test.ts`, `customer/tests/coverage.test.tsx` | Complete · **blocked from going live by X-4** (no boundary approved, so no area is active) |
| C06 Area not served | Shown from Home when outside every active area; live area names from the API; waitlist toggle; "Deliver somewhere else" | `customer/tests/coverage.test.tsx` | Complete · neighbourhood name and map held back until A-9 |
| Account deletion and export (B-14, P-3) | All three apps: typed confirmation, 30-day grace (DB-enforced), cancel, erase/anonymise at the end via the API scheduler with retries, kept categories, guard trigger, SMS notice, JSON export, admin A29 | `backend/test/p1.test.ts`; `{customer,shop,rider}/tests/privacy.test.tsx` | Complete · **periods pending X-1**; unpaid shop/rider balance check waits for Slice G |
| Terms and Privacy (B-18, P-4) | Drafts covering the 12 topics; served by the API with `status: draft`; in-app reader with draft banner; sign-up links open it; consent records the draft version | `shared/legal/test`, `backend/test/p1.test.ts`, `customer/tests/legal.test.tsx` | Complete as drafts · **X-2 entity name, X-3 counsel approval** |
| Mandatory updates (H-8, P-5) | Per-app, per-platform policy with approval; public release check; app blocks below the minimum, offers optional updates, handles a failed store open, reacts to any 426; rider hold during a job | `backend/test/deployment.test.ts`, `backend/test/p1.test.ts`, `customer/tests/release.test.tsx`, `admin/tests/service-areas.test.ts` | Complete · gate off until a policy is approved |
| Designs | C44–C49, S27–S30, R25–R28, A27–A29 | — | **Awaiting approval** |

Checks on the final commit: typecheck 16/16 packages, tests 14/14 packages (backend 14 files against Postgres,
customer 36, shop 9, rider 9, admin 13), lint clean, admin production build, workflow-path check.

**Still needed for Google Play (not in the P1 brief):** a public web page where people can ask for account deletion
without the app. It needs a design and a hosting choice; tracked in the Google Play guide.

**Not verified here:** the mobile flows on a device (Maestro needs an emulator build) and the store redirect on real
phones. The export's share sheet and the update screen's store link should be checked on Android before release.

