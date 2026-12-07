# Decision register

The single register of what has been decided and what is still pending. Four categories are kept apart:

| Category | Meaning | Section |
|---|---|---|
| **A · Approved decisions** | Decided by the product owner; implemented or to be implemented as written | §0.1 |
| **B · Temporary pilot assumptions** | Values used for the pilot; configurable, labelled *pilot*, reviewed with real data. Some are approved as pilot values; others are design placeholders still awaiting a decision | §0.2 |
| **C · Needs legal or Safaricom confirmation** | Cannot be settled by the product team alone | §0.3 |
| **D · Awaiting assets or information from the owner** | Inputs we need before a step can finish | §0.4 |

Interpretations made while applying decisions are listed in §0.5 so they can be confirmed or corrected. All other open questions are in `docs/decisions/open-decisions.md`.

## 0.1 Approved decisions

Approved 2026-12-01 in two rounds (D-1…D-15, then D-16…D-21). IDs are stable.

| ID | Decision | Replaces / closes | Where it is applied |
|---|---|---|---|
| D-1 | **Screen numbering.** Frame numbers (`F-C01…C41`, `F-S01…S26`, `F-R01…R22`, `F-A01…A21`) are canonical. Older board numbers are not used. A screen register is kept. | DI-1 | `docs/product/screen-register.md`, all docs |
| D-2 | **Commission: flat 8% for the pilot, all categories.** Calculated on each shop sub-order's eligible goods subtotal; delivery fees (and the service fee) excluded; refunds and eligible adjustments reflected in the final settlement; every calculation traceable; rate configurable by authorised admins with approval and audit. The 8/5/10% model is **not** implemented. | B-3 (commission part), DI-2 | `docs/payments/PAYMENT_ARCHITECTURE.md` §6.3; config `commission.rate_bp = 800`; frame A08 updated |
| D-3 | **Rounding.** Currency KES. Commission rounded to the nearest whole KSh, half up, separately for each shop sub-order. The same rounding function is used in payments, refunds and settlements. | B-4 | `packages/shared-utils (roundHalfUpKsh)`; DB CHECKs that payable/commission amounts are whole shillings |
| D-4 | ~~Automatic holds for Critical alerts, payout changes, integrity problems~~ — **superseded by D-16** (evidence-based conditions). Still in force: High alerts trigger extra verification or manual investigation and **do not** freeze funds. | B-12, DI-8 | `docs/fraud/FRAUD_AND_RISK.md`; frames A08, A10, A11, A15 updated |
| D-5 | **No automatic release.** The 72-hour auto-release is removed. An authorised person reviews and explicitly approves release or another outcome. Every hold and release records reason, related account or transaction, risk event, initiating system or admin, approving admin, timestamp and investigation outcome. | J1 board text | `fund_holds` table; A21; J1 updated |
| D-6 | **Maker-checker** for sensitive financial actions; the initiator can never approve their own action. | B-11 (principle) | `approval_requests` CHECK; A16 |
| D-7 | **Required admin screens** AG-1 Approvals inbox, AG-2 Fraud cases list, AG-3 Complete audit log, AG-4 Rider verification details — connected to their workflows. Inbox distinguishes pending, approved, rejected, escalated. Audit log filters by administrator, action, date, account, transaction. | AG gaps | Frames **A16, A17, A18, A19** |
| D-8 | **Stack:** Expo + React Native + TypeScript + Expo Router (mobile); Next.js + TypeScript (admin); Node.js + Express + TypeScript (API); Supabase Postgres, Auth, Storage. | — | `docs/product/implementation-plan.md` |
| D-9 | **SMS: Africa's Talking.** | T-1 | Supabase send-SMS hook adapter |
| D-10 | **Payments: Daraja; M-Pesa Paybill for collections; M-Pesa B2C for shop and rider settlements.** B2C account must have balance monitoring, transaction reconciliation and an admin-controlled float replenishment process. | T-3, T-4 (payout method part) | `docs/payments/PAYMENT_ARCHITECTURE.md` §6.8–6.9; new frame **A20** |
| D-11 | **Maps: Google Maps initially** for geocoding, directions, distance and rider navigation, behind a replaceable `MapsProvider` port. | T-5 | `MapsProvider` port in the API (`integrations/maps`) with a Google Maps adapter |
| D-12 | **Font: Satoshi.** Owner supplies original files/source. **No substitute font without approval.** Amended by D-21 (temporary development fallback allowed). | T-9 | `packages/design-system`; blocked until files arrive |
| D-13 | **Hosting: no production Supabase project** until the region review (Frankfurt vs Singapore) is done. Choosing a region does not by itself establish legal compliance; a data protection assessment, vendor agreements and safeguards are required. | T-2 | `docs/security/hosting-data-protection.md` |
| D-14 | **Financial & security baseline** (double-entry ledger, immutable history, server-side M-Pesa verification, idempotent callbacks, refund approval workflow, settlement records, RBAC, admin MFA, audit trails, fraud investigation records). No mobile app modifies ledger entries or approves its own settlements. | — | `03`, `04`, `06` |
| D-15 | **Process:** update specs/designs, don't invent missing rules, list unresolved decisions separately, no full implementation until outstanding decisions are documented. | — | `docs/decisions/open-decisions.md` |
| D-16 | **Automatic holds need specific, verifiable evidence** of one of: (1) confirmed payment-integrity failure (provider records conflict with ours: tampering, duplicate processing, unauthorised movement); (2) confirmed compromise of an account that can receive or move money; (3) payout-destination change **with** credible evidence of takeover, impersonation or unauthorised access; (4) confirmed coordinated fraud — multiple independent signals backed by transaction or identity evidence; (5) a valid legal or regulatory instruction. A risk score alone never holds money. Hold only the affected transaction or payout unless the whole account is necessary. Every hold has reason, evidence, linked transaction/account, timestamp and risk-rule reference; fraud staff are notified; a human reviews and decides; no expiry or automatic release; hold/release use maker-checker; full immutable audit trail. High alerts → extra verification, monitoring, manual review. | D-4 | `apps/api/src/modules/risk/auto-hold.policy.ts` (`evaluateAutoHold`, tested); `07` §7.3–7.7; A16, A17, A21 |
| D-17 | **Escrow/licensing is launch-blocking.** No unapproved customer-money holding arrangement is implemented or launched. Payments are built behind a feature flag, sandbox/test transactions only; no real customer funds held and no production payouts until a written Kenyan legal assessment and the Safaricom account arrangements are formally resolved. | — | config `payments.mode = sandbox` + sign-off refs; `effectivePaymentsMode` refuses production without both; admin shows "Payments: sandbox only"; `10` §10.3 |
| D-18 | **Forecast-based float management.** Warning below 30% of forecast 7-day payouts; Critical below 15% or unable to cover the next 48 h of approved payouts — configurable, reviewed with pilot data. Top-up: finance operator initiates, a **separate** authorised finance approver approves; record amount, source, destination, reason, reference, initiator, approver, timestamps and supporting evidence; no automated money movement. Proposed route: Paybill collections → reconciled → settle to bank per the Safaricom/bank arrangement → approved bank transfer replenishes B2C float → B2C payouts. **Do not assume Paybill funds can move directly to B2C float**; confirm with Safaricom. Statements via available Safaricom channels; daily imports; automated reconciliation where an approved API exists; reconcile callbacks, orders, Paybill statements, bank settlements, B2C payouts and the ledger; flag unmatched, duplicated, delayed and failed items; finance reconciliation dashboard; an API request is never proof of a completed payout. | N-4 (thresholds, process) | `apps/api/src/modules/settlements/float.service.ts`; `06` §6.8–6.9; A20 |
| D-19 | **Design incrementally.** Design and approve every screen of a slice before implementing that slice; don't delay Phase 0 for all 47 pending screens; the 11 smaller admin screens are designed before their admin functionality; keep all 47 in the register with IDs, dependencies and status; no improvised UI for any feature; approved designs are the visual source of truth. | N-12 | `docs/product/screen-register.md` §1.5–1.6 |
| D-20 | **Temporary Supabase test projects approved** (Frankfurt, Singapore): fake data only; no production credentials or services; measure DB, API, auth and realtime from the same Kenyan network; record results and a recommendation; delete both and confirm deletion. Permanent production project waits for the region decision and data-protection review. | N-11 | `tools/region-benchmark`, `docs/operations/region-benchmark.md` |
| D-21 | **Satoshi interim.** Satoshi remains required; a temporary development fallback (platform system font) is used until the files arrive; typography is not approved meanwhile; font configuration is centralised so files drop in without screen changes. | amends D-12 | `packages/design-system` (`fontStatus`, `fonts.manifest.ts`, `fonts:sync`) |

## 0.2 Temporary pilot assumptions

All live in `config_values` with `label = 'pilot'`, are changed only through maker-checker, and are reviewed after the pilot.

| Item | Pilot value | Status | Where |
|---|---|---|---|
| Commission | 8% flat, all categories | **Proposed pilot assumption, subject to merchant validation** (D-2, restated by K-6) | `commission.rate_bp` (seeded, configurable with approval) |
| Float thresholds | Warning < 30% of 7-day forecast; Critical < 15% or < next 48 h approved payouts | **Approved as initial values** (D-18) | `float.thresholds` (seeded) |
| Payments mode | Sandbox | **Approved** (D-17) until sign-off | `payments.mode` (seeded) |
| Refund single-approver limit | KSh 2,000 (A15) | Design value; confirm (B-11) | `refunds.single_approver_limit_ksh` (seeded) |
| Approval due time before escalation | 4 h | Proposal; confirm (N-3) | `approvals.due_seconds` (seeded) |
| Delivery fee, distance charge, service fee | KSh 130 + 30/extra pickup + 20/km over 2 km; KSh 30 | Design placeholders — **not decided** (B-3) | not seeded |
| Timeouts (request window, claim hold, quote validity, shop confirm, payment window) | 10 min / 3 min / 15 min / 2 min / ~10 min | Design placeholders — **not decided** (B-5) | not seeded |
| Pilot area | **City: Nairobi — approved** (P-1). **Proposed pilot neighbourhood: Roysambu** (K-2). Boundary: **pending approval** (B-1, A-8, X-4). Kileleshwa in the designs is a sample, not a decision | City decided; boundary pending | `public.cities` seeds Nairobi (`pilot`); **no service area is seeded or active** |
| Rider pay | KSh 190 sample | Design placeholder — **not decided** (B-7) | not seeded |

**Slice A rules adopted as pilot assumptions (2026-12-01, owner instruction "just build the apps"; recommendations from `docs/decisions/open-decisions.md` §10.7, to confirm after the pilot):**

| Item | Pilot rule | Where enforced |
|---|---|---|
| N-16 Customer phone change | Blocked while an order is in progress (`ACTIVE_ORDERS`); the old number is **notified** by SMS (no confirmation step); saved M-Pesa numbers don't change | API `/v1/me/phone-change/*`; C42–C43 copy |
| N-17 Staff invites | Link valid 24 h (Supabase has one email-code expiry for invites and resets; 72 h not possible without a custom flow); granting Super admin or Finance manager needs a second approver | `infrastructure/supabase/config.toml`; `staff.role_change` approval |
| N-18 Staff passwords | 12 characters minimum with letters and digits; reset link 24 h (same Supabase limit); other sessions signed out after a reset | `config.toml`; A25 |
| N-19 Authenticator reset | Maker-checker (`staff.mfa_reset`) | API + A16 |

**Copy held back in the built screens** (the approved frames state rules that are still open): C05 omits "within 3 km" (B-1, DI-4); R01 omits "paid daily" (B-7); S01 omits "Daily" from payouts (B-8); C02 and C38 omit the Kiswahili switch until the Kiswahili copy is supplied; C04/R24 omit "Call me with the code instead" (no voice-code provider connected). Terms/Privacy links open the in-app reader (CP-14), which shows the **draft** text with a draft banner (B-18). **C06** (P1): the heading says "We’re not in your area yet" instead of naming the customer's neighbourhood, and the map is left out — both need reverse geocoding and maps (A-9); the live area names come from the API, never from the frame; "Own a shop here?" shows only when `EXPO_PUBLIC_SHOP_APP_URL` is set.

## 0.3 Needs legal or Safaricom confirmation

| ID | Question | Owner | Blocks |
|---|---|---|---|
| L-1 | **Launch-blocking.** Written Kenyan payments/regulatory assessment: does collecting, holding, allocating and paying out require CBK authorisation or another regulated arrangement (National Payment System Act and Regulations)? Can a licensed PSP provide the collection/settlement structure? Is a trust or other safeguarding arrangement required? Legal treatment of refunds, failed orders, partial fulfilment, disputes and unclaimed funds. Approved money flow and contractual responsibilities documented. | Counsel | Production payments (D-17) |
| L-2 | ODPC registration as controller/processor; DPO appointment | Counsel / DPO | Launch |
| L-3 | Cross-border transfer basis for the chosen region; any processing that must stay in Kenya; consent for sensitive (biometric) data | Counsel / DPO | Production project (D-13) |
| L-4 | Tax: VAT on commission, service and delivery fees; eTIMS e-invoicing and receipt content; any withholding on payouts | Tax adviser | Receipts (CP-15), ledger accounts |
| L-5 | Consent wording for identity documents, selfies, location and device signals | Counsel / DPO | Slice A–B screens |
| L-6 | Pharmacy: what must be verified before a pharmacy can sell through Mtaani (premises licence, superintendent pharmacist, which products), and with which register (Pharmacy and Poisons Board) | Counsel | Pharmacy category (K-5) |
| S-1 | Actual settlement path: how Paybill collections settle to Mtaani's bank account, timing and statements | Safaricom + bank | Float process (A20), reconciliation |
| S-2 | B2C account set-up: shortcode, initiator, security credential, how the B2C float is funded from the bank, charges | Safaricom | Settlements (slice G) |
| S-3 | Which statement channels and APIs are available (organisation portal exports, statement/transaction status APIs) for Paybill, B2C and bank | Safaricom + bank | Automated reconciliation |
| S-4 | STK Push callback contents in production (e.g. whether phone numbers are masked) and Paybill account-reference behaviour | Safaricom | Payment verification (slice D) |
| S-5 | B2C result/timeout semantics and recommended retry/status-query practice; registered-name checks for payout numbers | Safaricom | Payouts, payout-number verification |

## 0.4 Awaiting assets or information from the owner

| ID | Item | Needed for |
|---|---|---|
| A-1 | Satoshi font files (Regular, Medium, Bold, Black; plus web formats) | Typography sign-off (D-21) |
| A-2 | Confirmation that the font licence allows committing the files to the private repository | Storing fonts in the repo |
| A-3 | Designer decision: designs use weight 800, Satoshi has Black (900) and Bold (700); which to map | Typography sign-off |
| A-4 | The shop app "loud bell" request sound (S21) | Shop notifications (slice C) |
| A-5 | App icons and splash artwork for the three apps | Store builds |
| A-6 | Supabase organisation access and a person in Kenya to run the region benchmark | Region decision (D-20) |
| A-7 | Names of at least **two** finance-authorised staff (maker and separate approver) and the first Super admin | Maker-checker in production; float top-ups |
| A-8 | Pilot **neighbourhood** boundaries (GeoJSON) — city Nairobi decided (P-1); registered legal entity name; counsel-approved Terms and Privacy text | Going live in any area (X-4); publishing legal text (X-2, X-3) |
| A-9 | Google Cloud project/billing for Maps; Firebase project; Expo/EAS and Play Console organisation access | Slices C, E; store builds |
| A-10 | Is `mtaani.co.ke` registered, and who controls its DNS? Needed for `api.`, `admin.` and the `*.staging.` names (H-5) | Staging and production deploys |
| A-12 | Mtaani's WhatsApp Business support number (K-7) | WhatsApp support links |
| A-11 | Accounts for the approved hosting: Render workspace, Sentry organisation (EU), GitHub Environments with at least two production approvers (H-7) | First staging deploy |

## 0.5 Interpretations to confirm

| # | How D-16 was applied | Why |
|---|---|---|
| I-1 | A payout-number change **without** evidence of takeover is **not** a hold. The payout simply isn't eligible until the new number is verified (a standard settlement check, PRD §6), so the shop is paid in the next run after verification. A16 now shows "Verify new payout number" instead of "Release held payout". | D-16 condition 3 requires credible takeover evidence; PRD §6 already requires verified payout details before any payout. |
| I-2 | A payment **amount mismatch** on its own is not a hold: the order stays unpaid (`under_review`) and the received amount sits as an unapplied receipt until an approved resolution. It becomes a hold only if evidence shows tampering or duplicate processing (condition 1). | Same reasoning; no money is paid out in either case. |
| I-3 | Manual holds by authorised staff (with maker-checker) remain allowed for High alerts under investigation, e.g. H-315. | D-16 restricts *automatic* holds; PRD §5 lets authorised people place holds. |

## 0.6 Design changes made to apply decisions (canvas versions 44–46)

| Frame | Change |
|---|---|
| A02–A15 | Sidebar: added **Approvals inbox** (A16), **B2C float** (A20), **Funds on hold** (A21); "Investigation cases" → A17; "Audit logs" → A18. Page counters now "/ 21". |
| A04 | "Riders" chip links to A19. |
| A08 | Commission card → flat 8% on each shop's goods subtotal, delivery excluded, half-up per shop. MT-48207 refund shown as held under the **Critical** case FR-1182 (H-311), not "High · auto-held". |
| A10 | "Money on hold" linked to A21 (KSh 10,220 across 3 holds after v46); open cases linked to A17; payout change described as waiting for verification, not a hold. |
| A11 | Timeline: refunds held "under the Critical-alert policy (H-311)". |
| A15 | Setting "Auto-hold refunds at ◆ High and above" → "Automatic holds: ■ Critical · payout change · integrity; release needs an authorised person". Audit excerpt no longer shows a High auto-hold or a gas commission change; link to the full audit log (A18). |
| S02 | Payout method: M-Pesa number in the owner's name only (Till/Paybill options removed, D-10). |
| A16, A17, A18, A20, A21, A08, A10, A11, A15 (v46) | D-16: holds shown only where verified evidence exists (H-311 coordinated fraud, H-320 payment-integrity failure, H-315 manual); payout-number change shown as verification (APR-2048), not a hold; amount mismatch shown as an unapplied receipt. D-18: A20 rebuilt with 7-day forecast cover, 48 h test, bank-routed top-up with evidence and separate finance approver, statement imports, reconciliation by source with unmatched/duplicated/delayed/failed counts, sandbox banner. |
| J1 board | "auto-hold money" → "money held only for Critical"; "Held money released by default after 72 h" → "Escalated to Super admin · held money never released automatically". |
| New | **A16** Approvals inbox · **A17** Investigation cases · **A18** Audit log · **A19** Rider verification · **A20** B2C float & reconciliation · **A21** Funds on hold. |

A20 and A21 were added because D-5 and D-10 introduce workflows (hold register, float replenishment, reconciliation) that had no screen.

**Not updated:** the interactive prototypes in `docs/design/prototypes/` (secondary reference) still show the old behaviour. The frames are the source of truth.

## 0.7 Architecture and deployment decisions (approved 2026-12-07)

The owner approved every recommendation in the [architecture inspection](reviews/2026-12-07-architecture-inspection.md)
(Q-1…Q-8) and the [deployment proposal](reviews/2026-12-07-deployment-architecture-proposal.md) (H-1…H-10).
Records: ADR 0002 (structure) and ADR 0003 (deployment). Paths in the "Implemented in" column are as of the
decision; Q-10 (ADR 0004) moved the applications to five top-level folders, so current paths are in
[PROJECT_STRUCTURE.md](../architecture/PROJECT_STRUCTURE.md).

| ID | Decision | Implemented in |
|---|---|---|
| Q-1 | Adopt the brief's names: `*-mobile`, `admin-web`, `validation`, `shared-utils`, `permissions`, `auth`, `constants`, `docs/` sections and the 14 named documents | ADR 0002; [PROJECT_STRUCTURE.md](../architecture/PROJECT_STRUCTURE.md) |
| Q-2 | Keep `apps/worker` as its own process; it never imports API code. **Superseded by Q-10:** still its own process and Render service, now the backend's second entry point | `backend/src/worker.ts`, `deploy-backend.yml` |
| Q-3 | Supabase project lives in `infrastructure/supabase` (`--workdir infrastructure`) | `infrastructure/supabase` |
| Q-4 | One `design-system` package with `tokens`, `preset` and `native` entry points | `packages/design-system` |
| Q-5 | Payments (sandbox) stay before dispatch in the slice order | [implementation-plan.md](../product/implementation-plan.md) |
| Q-6 | Sentry (EU region) for errors, performance and uptime, with PII scrubbing | API, worker, admin; mobile deferred (below) |
| Q-7 | Vitest; Jest + React Native Testing Library per app; Maestro for mobile flows; Playwright for admin | [TESTING_STRATEGY.md](../development/TESTING_STRATEGY.md) |
| Q-8 | API module names `order-orchestration`, `fraud`, `audit-logs`, `administration` | `apps/api/src/modules` |
| H-1 | Render hosts API, worker, admin and Redis, in the same region as the environment's Supabase project | `infrastructure/deployment/render.yaml` |
| H-2 | Admin on the same host (one processor agreement, build once and promote) | `deploy-admin.yml` |
| H-3 | Admin calls the API from its server only; no `NEXT_PUBLIC_API_URL` | `apps/admin-web/src/utils/env.ts`, lint rule |
| H-4 | Worker deployed separately. **Changed by Q-10:** its own Render service, deployed with the API's image digest in the same run | `deploy-backend.yml` |
| H-5 | Staging at `api.staging.` / `admin.staging.mtaani.co.ke` | Waits on A-10 |
| H-6 | Sentry as error tracking and uptime | [monitoring](../../infrastructure/monitoring/README.md) |
| H-7 | Production deploys need GitHub Environment approval by a second person (at least two approvers) | Waits on A-11 |
| H-8 | Minimum-supported app version gate (426) with three update screens, designed before Slice C ships to stores | P1: per-app, per-platform policies (`app_release_policies`, admin A28, maker-checker); `/v1/public/app-release`; update screens built in all three apps (frames C48, S30, R28 await approval). Gate stays off until a policy is approved |
| H-9 | Android first; iOS profiles kept ready | EAS profiles, mobile workflows |
| H-10 | Staging Supabase project now, fake data only, in the region the benchmark favours | Waits on A-6 / A-11 |
| Q-9 | ~~npm workspaces instead of pnpm~~ (owner's choice, 2026-12-07). **Superseded by Q-10** the same day: back to pnpm | — |
| Q-10 | **Five top-level application folders** `customer/`, `shop/`, `rider/`, `admin/`, `backend/` (owner's request, 2026-12-07, [plan](reviews/2026-12-07-five-app-restructure-plan.md) approved with its proposals): worker inside `backend/` as a second entry point (one image, two Render services, tag `backend@x.y.z`); `packages/` → `shared/` (`@mtaani/utils`, `@mtaani/supabase-client`); `infrastructure/supabase` → `supabase/`; `design/` → `docs/design/`; pnpm workspaces + Turborepo | ADR 0004; [PROJECT_STRUCTURE.md](../architecture/PROJECT_STRUCTURE.md); `pnpm-workspace.yaml`; `deploy-{customer,shop,rider,admin,backend,database}.yml` |

**Deferred:** mobile error tracking (`@sentry/react-native`) needs a DSN and a native build to verify; it is added
before the first store release.

## 0.8 P1 blocker decisions (approved 2026-12-07)

The owner's "P1 blocker decisions" and "pilot location decision" instructions. What is decided is listed here;
what still needs someone outside the team is in §0.9. Nothing below invents a boundary, a legal name or a
retention period.

| ID | Decision | Implemented in |
|---|---|---|
| P-1 | **Pilot city: Nairobi, Kenya.** Service areas are neighbourhood polygons configured in admin — never city names, never a radius check, never all of Nairobi as one zone. Expansion to more neighbourhoods and other Kenyan cities needs no code change (a city row, then areas) | `supabase/migrations/0005_*` (`cities`, `service_areas`); `@mtaani/utils` `geo.ts`; API `/v1/admin/service-areas`, `/v1/coverage`; admin `/neighbourhoods` (A13 / A27) |
| P-2 | **Service areas (B-1, A-8):** create, draw or upload a boundary, edit, activate (maker-checker), deactivate (immediate, reasoned), check delivery coordinates, per-area delivery charges and ordering hours, a pause switch, multiple areas. Customers outside every active area see C06. Mobile apps hold no boundaries | Same; customer `(tabs)/index.tsx` → C06 |
| P-3 | **Account deletion and export (B-14)** in all three apps from profile settings: signed-in, typed confirmation, **30-day grace period**, cancellable; personal data erased or anonymised at the end; financial, tax, fraud, dispute, consent and audit records kept with restricted access; every request and its status recorded; JSON export on demand | `account_deletion_requests`, `data_export_requests`; API `/v1/me/deletion`, `/v1/me/export`; scheduler; screens C44–C46, S27–S29, R25–R27; admin A29 |
| P-4 | **Terms and Privacy (B-18):** product name **Mtaani**. The legal entity name is configurable and shows "pending confirmation" until set. Draft Terms and Privacy Policy cover the 12 required topics and are marked **draft — awaiting Kenyan legal review** everywhere they appear | `shared/legal`; API `/v1/public/legal/:id`; env `LEGAL_ENTITY_NAME`; reader C47 |
| P-5 | **Mandatory updates (H-8):** independent minimum per app (and platform). The API returns installed, minimum, latest, whether mandatory, store link and message. Below the minimum the app is blocked (CP-17, SP-10, RP-12); optional updates offered; failed store opens handled | `app_release_policies`; `/v1/public/app-release`; `ReleaseGate` in `@mtaani/auth`; admin A28 |

**New pilot assumptions under B-11** (who approves what; confirm after the pilot):

| Item | Pilot rule | Where |
|---|---|---|
| Activating a service area | Operations manager or Super admin, not the requester | `CHECKER_ROLES['service_area.activate']` |
| Changing a live area (boundary, fees, hours, limits) | Finance manager or Super admin, with a reason | `CHECKER_ROLES['service_area.change']` |
| Changing an app version rule | Operations manager or Super admin | `CHECKER_ROLES['app_release.change']` |
| Who manages areas and version rules | Operations manager, Super admin | `service_areas.manage`, `app_releases.manage` |
| Who sees privacy requests | Customer support, Super admin (ids masked) | `privacy_requests.view` |
| Deactivating an area | Immediate, no second approver (stopping is always safe), reason logged | API `deactivate` |
| Deletion retries | Up to 5 attempts, then marked failed for an engineer | `processDueDeletions` |
| Shops and riders with unpaid balances | Deletion is to be blocked until paid out — **hook in place, rule built with Slice G** | `deletionBlockers` |

## 0.9 External approval dependencies (P1)

P1 is built and tested; these four items are outside the team's control. Until each is resolved the system
behaves safely as described.

| ID | Dependency | Who | Until resolved |
|---|---|---|---|
| X-1 | **Final legal retention periods** for each kept category | Kenyan counsel | Apps say "Period set by law — awaiting legal confirmation"; kept records are never deleted. Proposed periods: [DATA_RETENTION.md](../legal/DATA_RETENTION.md) |
| X-2 | **Registered legal entity name** | Owner | `LEGAL_ENTITY_NAME` empty → documents show "[Registered legal entity name — pending confirmation]" |
| X-3 | **Final legal approval of Terms and Privacy** | Kenyan counsel | Served as `status: draft` with the draft banner; consent records the draft version. On approval: update `shared/legal`, set `LEGAL_STATUS = 'approved'`, bump `LEGAL_VERSIONS` |
| X-4 | **Approved pilot neighbourhood boundary** | Owner | No area exists or is active; every customer sees C06 and can join the waitlist. Ops adds the approved polygon in admin and requests activation |

## 0.10 Kenyan market requirements (2026-12-07)

From the owner's "Kenyan market product requirements" brief. Item-by-item status and plan:
[kenya-market-requirements.md](../product/kenya-market-requirements.md).

| ID | Decision | Applied in |
|---|---|---|
| K-1 | **Kenya-first, request-first.** Not a generic international or catalogue-first app: customers describe needs, shops confirm and price, one combined order, one rider, several shops | Existing approved flows C08–C16; plan unchanged |
| K-2 | Pilot: Kenya, KES, Nairobi; **proposed** neighbourhood **Roysambu** — boundary still requires approval (X-4) | P1 service areas; no area seeded |
| K-3 | Pilot targets: **30 shops, 5–8 riders** | Pilot dashboard targets (A14, Slice I) |
| K-4 | Launch categories in priority order: groceries; fruits & vegetables; butcheries; household essentials; drinking water; cooking gas. More later as data, without restructuring. Partly answers B-2 | Slice C categories |
| K-5 | **Pharmacy** stays off until a regulatory verification is defined and recorded (L-6) | Slice B/C activation rules |
| K-6 | Commission configurable; **8% is a proposed pilot assumption subject to merchant validation** (restates D-2's status) | `commission.rate_bp` |
| K-7 | Localisation: +254 validation, KSh, English with Kiswahili readiness, M-Pesa, Kenyan addresses (estate, apartment, block, floor, house, landmark, GPS), SMS, WhatsApp support link | See the traceability doc; A-12 |
| K-8 | Delivery fees transparent and configurable by service area and distance, shown before payment | P1 `service_areas` fee columns; C16 |
| K-9 | Pilot reporting per area: shops onboarded/active, requests, completed/failed orders, shop response time, rider performance, delivery time, refunds, repeat customers, revenue, contribution margin (definition N-21) | A14 (Slice I) |

## 0.11 Owner decisions — design phase and reporting (2026-12-07)

| ID | Decision | Applied in |
|---|---|---|
| M-1 | **Contribution margin = Platform revenue − Variable operating costs.** Included: shop commissions, delivery fees retained, rider payments, M-Pesa charges, SMS costs, refunds and compensation, delivery subsidies and promotions. Fixed overheads excluded. Reported per order, as a percentage, per category and per service area; transparent and configurable. Resolves N-21. Interpretation confirmed in M-1a–M-1e; the rate inputs and B-7 remain outstanding | [contribution-margin.md](../product/contribution-margin.md); A14 (Slice I) |
| M-1a | **Rates:** no M-Pesa or SMS rate is invented or hardcoded. Actual M-Pesa charges and SMS provider invoices or tariffs are used once available. Rates are configurable, each with effective dates and a recorded source; provisional until verified; any figure using an estimated rate is labelled as such | contribution-margin.md §5 |
| M-1a (updated) | **Rates come from environment variables** supplied by the owner per environment (`CM_MPESA_COLLECTION_FEES`, `CM_MPESA_PAYOUT_FEES`, `CM_SMS_UNIT_COST`, optional `CM_OTHER_PROVIDER_FEES_PER_ORDER`, with `CM_RATES_SOURCE`, `CM_RATES_EFFECTIVE_FROM`, `CM_RATES_STATUS`). Not hardcoded, not set in admin. Server-only; never sent to apps, API responses, logs or admin. Decimal-safe integer arithmetic. A missing rate marks the margin incomplete and names the variable. Supersedes the "platform settings" wording above | `backend/src/config/env.ts`, `backend/src/modules/reporting/`; ENVIRONMENT_VARIABLES.md |
| M-1b | **Delivery fees:** the full delivery fee retained by Mtaani is platform revenue; rider payments are a variable cost; rider pay is never subtracted twice | contribution-margin.md §2 |
| M-1c | **Service fee:** the customer service fee retained by Mtaani is platform revenue. Taxes collected on behalf of the government are excluded | contribution-margin.md §2 |
| M-1d | **Category split:** shared order costs are allocated by each category's share of the goods total. Original order-level costs stay visible; category amounts are labelled *apportioned*, not directly measured | contribution-margin.md §4 |
| M-1e | **Rider pay** per order stays pending B-7. No invented rider payment figures; margins without it are labelled incomplete | contribution-margin.md §3 |
| M-2 | **Roysambu stays the proposed pilot neighbourhood** until its boundary is approved (restates K-2, X-4) | P1 service areas; nothing seeded |
| M-3 | **Legal entity name stays configurable** (`LEGAL_ENTITY_NAME`); nothing invented (restates X-2) | `shared/legal`, backend env |
| M-4 | **WhatsApp support stays configurable** until the business number is supplied (A-12). The link is hidden while the number is empty; no number is invented | Help screens (Slice F); frames show `[A-12]` |
| M-5 | **Kiswahili stays disabled** until reviewed translations exist. `profiles.locale` may hold `sw`, but the switch is hidden and no machine translation is shipped | C02, C38 |
| M-6 | **Account deletion and data retention remain subject to Kenyan legal review.** The 30-day grace period (P-3) is a product behaviour, **not** legal approval of the retention policy. Legal documents stay marked *draft* until counsel approves them (X-1, X-3) | P1 deletion; legal reader banner |
| M-7 | Slice B designs authorised: SP-1, SP-2, SP-7, SP-8, RP-2, AP-1, using the approved design system. **Implementation waits for the owner's approval of the frames** | S31–S37, R29–R30, A30 |

M-2 to M-6 confirmed again by the owner on 2026-12-07 as recorded above. Slice B implementation still waits for the owner's explicit approval of the frames (M-7).
