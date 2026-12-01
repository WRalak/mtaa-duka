# 0 · Decisions log

Approved by the product owner on 2026-12-01. These override anything older in the PRD annotations, the boards or the first plan. Earlier decision IDs (B-x, T-x) are kept so references stay stable.

| ID | Decision | Replaces / closes | Where it is applied |
|---|---|---|---|
| D-1 | **Screen numbering.** Frame numbers (`F-C01…C41`, `F-S01…S26`, `F-R01…R22`, `F-A01…A21`) are canonical. Older board numbers are not used. A screen register is kept. | DI-1 | `01-screen-register.md`, all docs |
| D-2 | **Commission: flat 8% for the pilot, all categories.** Calculated on each shop sub-order's eligible goods subtotal; delivery fees (and the service fee) excluded; refunds and eligible adjustments reflected in the final settlement; every calculation traceable; rate configurable by authorised admins with approval and audit. The 8/5/10% model is **not** implemented. | B-3 (commission part), DI-2 | `06-financial-workflows.md` §6.3; config `commission.rate_bp = 800`; frame A08 updated |
| D-3 | **Rounding.** Currency KES. Commission rounded to the nearest whole KSh, half up, separately for each shop sub-order. The same rounding function is used in payments, refunds and settlements. | B-4 | `packages/domain/money.roundHalfUpKsh`; DB CHECKs that payable/commission amounts are whole shillings |
| D-4 | **Automatic holds only for:** (a) Critical fraud alerts where there is a credible risk; (b) payout account/detail changes needing verification; (c) confirmed payment or settlement integrity problems. High alerts trigger extra verification or manual investigation and **do not** freeze funds. | B-12, DI-8 | `07-fraud-risk-workflows.md`; frames A08, A10, A11, A15 updated |
| D-5 | **No automatic release.** The 72-hour auto-release is removed. An authorised person reviews and explicitly approves release or another outcome. Every hold and release records reason, related account or transaction, risk event, initiating system or admin, approving admin, timestamp and investigation outcome. | J1 board text | `fund_holds` table; A21; J1 updated |
| D-6 | **Maker-checker** for sensitive financial actions; the initiator can never approve their own action. | B-11 (principle) | `approval_requests` CHECK; A16 |
| D-7 | **Required admin screens** AG-1 Approvals inbox, AG-2 Fraud cases list, AG-3 Complete audit log, AG-4 Rider verification details — connected to their workflows. Inbox distinguishes pending, approved, rejected, escalated. Audit log filters by administrator, action, date, account, transaction. | AG gaps | Frames **A16, A17, A18, A19** |
| D-8 | **Stack:** Expo + React Native + TypeScript + Expo Router (mobile); Next.js + TypeScript (admin); Node.js + Express + TypeScript (API); Supabase Postgres, Auth, Storage. | — | `08-implementation-plan.md` |
| D-9 | **SMS: Africa's Talking.** | T-1 | Supabase send-SMS hook adapter |
| D-10 | **Payments: Daraja; M-Pesa Paybill for collections; M-Pesa B2C for shop and rider settlements.** B2C account must have balance monitoring, transaction reconciliation and an admin-controlled float replenishment process. | T-3, T-4 (payout method part) | `06-financial-workflows.md` §6.8–6.9; new frame **A20** |
| D-11 | **Maps: Google Maps initially** for geocoding, directions, distance and rider navigation, behind a replaceable `MapsProvider` port. | T-5 | `packages/domain` port + `adapters/google-maps` |
| D-12 | **Font: Satoshi.** Owner supplies original files/source. **No substitute font without approval** (Plus Jakarta Sans is not used as a fallback in the apps). | T-9 | `packages/tokens`; blocked until files arrive |
| D-13 | **Hosting: no production Supabase project** until the region review (Frankfurt vs Singapore) is done. Choosing a region does not by itself establish legal compliance; a data protection assessment, vendor agreements and safeguards are required. | T-2 | `09-hosting-data-protection.md` |
| D-14 | **Financial & security baseline** (double-entry ledger, immutable history, server-side M-Pesa verification, idempotent callbacks, refund approval workflow, settlement records, RBAC, admin MFA, audit trails, fraud investigation records). No mobile app modifies ledger entries or approves its own settlements. | — | `03`, `04`, `06` |
| D-15 | **Process:** update specs/designs, don't invent missing rules, list unresolved decisions separately, no full implementation until outstanding decisions are documented. | — | `10-open-decisions.md` |

## Design changes made to apply these decisions (canvas versions 44–45)

| Frame | Change |
|---|---|
| A02–A15 | Sidebar: added **Approvals inbox** (A16), **B2C float** (A20), **Funds on hold** (A21); "Investigation cases" → A17; "Audit logs" → A18. Page counters now "/ 21". |
| A04 | "Riders" chip links to A19. |
| A08 | Commission card → flat 8% on each shop's goods subtotal, delivery excluded, half-up per shop. MT-48207 refund shown as held under the **Critical** case FR-1182 (H-311), not "High · auto-held". |
| A10 | "Money on hold" now KSh 12,954 across 4 holds, linked to A21; open cases 7, linked to A17; payout pause described as payout-change policy. |
| A11 | Timeline: refunds held "under the Critical-alert policy (H-311)". |
| A15 | Setting "Auto-hold refunds at ◆ High and above" → "Automatic holds: ■ Critical · payout change · integrity; release needs an authorised person". Audit excerpt no longer shows a High auto-hold or a gas commission change; link to the full audit log (A18). |
| S02 | Payout method: M-Pesa number in the owner's name only (Till/Paybill options removed, D-10). |
| J1 board | "auto-hold money" → "money held only for Critical"; "Held money released by default after 72 h" → "Escalated to Super admin · held money never released automatically". |
| New | **A16** Approvals inbox · **A17** Investigation cases · **A18** Audit log · **A19** Rider verification · **A20** B2C float & reconciliation · **A21** Funds on hold. |

A20 and A21 were added because D-5 and D-10 introduce workflows (hold register, float replenishment, reconciliation) that had no screen.

**Not updated:** the interactive prototypes in `design/prototypes/` (secondary reference) still show the old behaviour. The frames are the source of truth.
