# 5 · Missing screens, missing states and design inconsistencies

Per the brief, **no design decisions are made here**: each item needs a designer/owner answer before the slice that depends on it. "Slice" = where it blocks.

## 5.1 Missing screens

### Customer app
| # | Missing | Why it's needed | Slice |
|---|---|---|---|
| CG-1 | Typed estate / address search (C05 "Type my estate instead") | Location fallback for users who deny GPS | C |
| CG-2 | Quote expired → "re-ask same shops" (J1 failure path) | Quotes expire after 15 min | C |
| CG-3 | Scheduled send confirmation (C40 "Send at 7:30 am") | User needs to see/cancel a scheduled request | C |
| CG-4 | Saved places list/edit; M-Pesa numbers management (C38 rows) | Only entry rows exist | C/D |
| CG-5 | Payment failure variants: STK timeout, user cancelled (1032), Safaricom unreachable, wrong PIN, payment window expired | C21 shows only insufficient funds | D |
| CG-6 | Payment-window expired / basket released | C21 "Shops will hold your basket for 9:12" — what happens at 0:00 | D |
| CG-7 | Message rider (C26 "Message") and support chat (C33 "Chat") conversation UIs | Buttons exist, no thread screens | E/F |
| CG-8 | Failed delivery from the customer's side (rider waited, couldn't reach you) | R16 has rider side only | E |
| CG-9 | Order under review for reasons other than payment (code locked, failed delivery, risk) | C32 lists the state only | E |
| CG-10 | Refund decided / refund paid detail, partial refund outcome | C35 shows "Outcome" placeholder | F |
| CG-11 | Appeal a decision (PRD fair-explanation; A11 says "how to appeal within 14 days") | C37 covers explanation before decision only | H |
| CG-12 | Restricted account states on Home (block new orders; refunds paused banner) | A05 restrictions are user-visible | H |
| CG-13 | Data export & delete-account flows (C38 links) | KDPA | A/F |
| CG-14 | Terms and Privacy content screens | C03 links | A |
| CG-15 | Receipt PDF / share layout (C20, C30) | | D |
| CG-16 | Change phone number (self-service) | Admin has "Move account to a new number" only | A |

### Shop app
| # | Missing | Slice |
|---|---|---|
| SG-1 | "I work at a shop already" → invite acceptance / join flow (S01) | B |
| SG-2 | Application pending / ask-for-changes / rejected states after S03 | B |
| SG-3 | Sold out after payment: choose which lines (S11 "Something sold out") | E |
| SG-4 | Handover problem report (S13 "Report a problem"), rider-QR scanner | E |
| SG-5 | Shop paused/restricted by Mtaani + "explain" (PRD §5 fair way to explain, for shops) | H |
| SG-6 | Statement tab (S19), help & training videos, close shop account (S21) | G |
| SG-7 | Employee permission editor (S20) | B |
| SG-8 | Document expiry / re-upload | B |
| SG-9 | Customer removed your item / quote not chosen notification state | C |

### Rider app
| # | Missing | Slice |
|---|---|---|
| RG-1 | Rider phone sign-in (OTP) screens in rider styling | A |
| RG-2 | Application pending / rejected states (after R02) | B |
| RG-3 | Job offer expired / taken by another rider | E |
| RG-4 | "Item missing at shop" flow (R10) | E |
| RG-5 | Code locked after 3 attempts; "too far from the drop pin" rejection | E |
| RG-6 | "Customer has no phone with them?" alternative proof (R14) | E |
| RG-7 | "Problem on the road" (R13) and job cancelled/reassigned mid-route | E |
| RG-8 | Cash-out confirmation, payout history, payout number change + paused (rider equivalents of S19/S23/S24) | G |
| RG-9 | Suspended-from-jobs notice + explain (A07 says rider can reply in app) | H |
| RG-10 | SOS active state; incident ticket thread | F |
| RG-11 | Android background-location prominent disclosure (Play policy) before R22 | E |

### Admin (Mtaani Ops)
| # | Missing | Slice |
|---|---|---|
| AG-1 | **Approvals inbox** for second approvers (refunds above limit, suspend/ban, holds, config publish, role changes) | A/F |
| AG-2 | Shops list page (sidebar "Shops"; A06 is a detail page) | B |
| AG-3 | Investigation cases list (sidebar) — only case detail A11 exists | H |
| AG-4 | Full audit log page with filters/export (A15 has an excerpt) | A |
| AG-5 | Platform settings full page: draft → approval → publish history (A15 excerpt) | C |
| AG-6 | Staff invite, TOTP enrolment, password reset, session management | A |
| AG-7 | Risk rules & thresholds editor (A10 "Rules & thresholds") | H |
| AG-8 | Appeals queue and customer/shop/rider explanation review | H |
| AG-9 | Rider verification detail (A04 shows a shop application) | B |
| AG-10 | Settlement batch detail, payout detail, unmatched-receipt resolution, reconciliation report, manual ledger adjustment form | D/G |
| AG-11 | Full order detail page (A03 side panel only) | E |
| AG-12 | Coverage polygon draw/edit interaction states (A13 is static) | C |
| AG-13 | Data-subject requests (KDPA export/deletion) handling | F |
| AG-14 | Notification/SMS template management | C |
| AG-15 | Admin responsive behaviour below 1440 px (frames are fixed 1440; Components says tables scroll below 900 px) | A |

## 5.2 Missing states

The states board (X1) designs six: C39–C41, S25–S26, R21–R22. Every other screen needs loading / empty / error / success. **Proposal (needs sign-off):** apply the component-library patterns (Components board: skeleton list, empty state with one action, error state with "Try again", success toast/state) consistently, and list per-screen copy in `docs/copy/` for review. Screens with no designed empty state include C29 (no orders), C36 (no notifications), S06 (no requests while online — S25 covers dashboard only), S14, S19, R18, A03/A05/A07/A09/A10 tables.

## 5.3 Inconsistencies found in the designs

| # | Where | Inconsistency | Needed |
|---|---|---|---|
| DI-1 | Boards vs frames | Boards (N1, J1, Z1, C7-PRD, S4-PRD, A-boards) use an older numbering (e.g. "C31 Area not served" = F-C06; "A6 permissions" = F-A15). | Confirm F-* numbering is canonical (assumed). |
| DI-2 | Commission | Flat 8% (S01, S09, S17, A06, Z1) vs per-category 8/5/10% (A08) vs audit "gas 6% → 5%" (A15); A08's money record applies 8% to the gas item. | B-3 |
| DI-3 | Distance charge | KSh 20/km over 2 km (Z1, A15) vs pending change to 25/km (A13). | B-3 |
| DI-4 | Radius | C05 copy "shops within 3 km"; config radius 2 km (A13, S21). | B-1 |
| DI-5 | Categories | S02 offers "Eggs & milk" and "Dry goods", which are not launch categories; C07 says "Nyama", C09 "Drinking water", "Electronics & phone". | B-2 |
| DI-6 | Refund liability | S15: KSh 120 refund → "KSh 110 comes from your next payout" (shop pays net of commission) — not stated anywhere as a rule. | B-6 |
| DI-7 | Payout charges | S17 "M-Pesa payout charges KSh 0" vs S18 "Withdraw now · KSh 15 fee". | B-8 |
| DI-8 | Auto holds | A10/A15 auto-hold refunds at risk ≥ High; PRD §5 says only authorised people place holds (Critical may "temporarily stop"). J1 adds "held money released by default after 72 h". | B-12 |
| DI-9 | Rider documents | R01 adds logbook/owner's letter; R02 makes good conduct "optional now · needed in 30 days"; brief lists good conduct as required. | B-13 |
| DI-10 | Pickup code | 3 digits (S13, R10) — weak against guessing. | B-10 |
| DI-11 | Payout destinations | S02 offers Till/Paybill payouts; B2C pays phone numbers only (Till/Paybill need B2B APIs). | T-4 |
| DI-12 | Rider pay | R17 shows delivery pay + multi-stop bonus + waiting-time pay + weekly target bonus; A08 shows a single "Owed to rider". | B-7 |
| DI-13 | Wait window | C11 lets the customer pick the wait ("10 min ▾"); options not defined. | B-5 |
| DI-14 | Admin data | All admin frames are labelled "Sample data"; figures must come from the API. | — (noted) |
