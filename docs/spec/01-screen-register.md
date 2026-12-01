# 1 · Screen register (final inventory)

The single list of screen identifiers (D-1). Use these IDs in tickets, commits, tests and design comments.

- **Canonical IDs:** `C01–C41` customer, `S01–S26` shop, `R01–R22` rider, `A01–A21` admin = **110 designed screens**.
- **Source:** `design/screens/F-<ID>.dc.html`, mirrored on the design canvas (claude.ai/artifact/Wi2M2iFURrrTYbFd9Hoytb, page "0 · Clickable flow", version 44).
- **Older numbering** on the boards (N1, J1, Z1, C7-PRD, S4-PRD, A*/F* boards) is historical. Where a board gives a number, it is listed below as "older reference"; it must not be used in new work.
- **New IDs:** new screens take the next free number in their app (next: C42, S27, R23, A22). An ID is never reused, even if a screen is deleted.
- **Pending screens** (§1.5) have placeholder IDs (`CP-`, `SP-`, `RP-`, `AP-`). They get a real ID when they are designed.

## 1.1–1.4 Designed screens

### Customer app — Mtaani (41)

| ID | Screen | Frame file | Status | Older reference |
|---|---|---|---|---|
| C01 | Splash | `design/screens/F-C01.dc.html` | Designed | — |
| C02 | Onboarding | `design/screens/F-C02.dc.html` | Designed | — |
| C03 | Phone number | `design/screens/F-C03.dc.html` | Designed | — |
| C04 | OTP verification | `design/screens/F-C04.dc.html` | Designed | — |
| C05 | Location permission | `design/screens/F-C05.dc.html` | Designed | — |
| C06 | Area not served yet | `design/screens/F-C06.dc.html` | Designed | Board C7-PRD #31 |
| C07 | Home | `design/screens/F-C07.dc.html` | Designed | — |
| C08 | Search & shopping request | `design/screens/F-C08.dc.html` | Designed | — |
| C09 | Shopping categories | `design/screens/F-C09.dc.html` | Designed | — |
| C10 | Common shopping items | `design/screens/F-C10.dc.html` | Designed | — |
| C11 | Request summary | `design/screens/F-C11.dc.html` | Designed | — |
| C12 | Shop responses (claiming) | `design/screens/F-C12.dc.html` | Designed | — |
| C13 | Available & unavailable items | `design/screens/F-C13.dc.html` | Designed | — |
| C14 | Shop quotations | `design/screens/F-C14.dc.html` | Designed | — |
| C15 | Alternative suggestion | `design/screens/F-C15.dc.html` | Designed | — |
| C16 | Combined order summary | `design/screens/F-C16.dc.html` | Designed | — |
| C17 | Delivery address | `design/screens/F-C17.dc.html` | Designed | — |
| C18 | M-Pesa checkout | `design/screens/F-C18.dc.html` | Designed | — |
| C19 | Payment processing | `design/screens/F-C19.dc.html` | Designed | — |
| C20 | Payment confirmation | `design/screens/F-C20.dc.html` | Designed | — |
| C21 | Error · Payment didn’t go through | `design/screens/F-C21.dc.html` | Designed | — |
| C22 | Payment being checked | `design/screens/F-C22.dc.html` | Designed | C7-PRD #33 |
| C23 | Order tracking | `design/screens/F-C23.dc.html` | Designed | — |
| C24 | Multiple shop collection | `design/screens/F-C24.dc.html` | Designed | — |
| C25 | Item can’t be supplied after payment | `design/screens/F-C25.dc.html` | Designed | C7-PRD #34 |
| C26 | Rider tracking | `design/screens/F-C26.dc.html` | Designed | — |
| C27 | Delivery confirmation | `design/screens/F-C27.dc.html` | Designed | — |
| C28 | Ratings & reviews | `design/screens/F-C28.dc.html` | Designed | — |
| C29 | Order history | `design/screens/F-C29.dc.html` | Designed | — |
| C30 | Order details | `design/screens/F-C30.dc.html` | Designed | — |
| C31 | Reorder | `design/screens/F-C31.dc.html` | Designed | — |
| C32 | Order states & cancellation | `design/screens/F-C32.dc.html` | Designed | C7-PRD #32 |
| C33 | Customer support | `design/screens/F-C33.dc.html` | Designed | — |
| C34 | Refund request | `design/screens/F-C34.dc.html` | Designed | — |
| C35 | Support case created | `design/screens/F-C35.dc.html` | Designed | C7-PRD #36 |
| C36 | Notifications | `design/screens/F-C36.dc.html` | Designed | C7-PRD #35 |
| C37 | Account check — explain | `design/screens/F-C37.dc.html` | Designed | C7-PRD #37 |
| C38 | Profile & settings | `design/screens/F-C38.dc.html` | Designed | — |
| C39 | Customer · Loading on slow data | `design/screens/F-C39.dc.html` | Designed | X1 states |
| C40 | Customer · No shop replied | `design/screens/F-C40.dc.html` | Designed | X1 states |
| C41 | Customer · Offline | `design/screens/F-C41.dc.html` | Designed | X1 states |

### Shop app — Mtaani Duka (26)

| ID | Screen | Frame file | Status | Older reference |
|---|---|---|---|---|
| S01 | Shop onboarding | `design/screens/F-S01.dc.html` | Designed | — |
| S02 | Business registration | `design/screens/F-S02.dc.html` | Designed · updated for D-10 | — |
| S03 | Document verification | `design/screens/F-S03.dc.html` | Designed | — |
| S04 | Shop dashboard | `design/screens/F-S04.dc.html` | Designed | — |
| S05 | Online / offline | `design/screens/F-S05.dc.html` | Designed | — |
| S06 | Incoming requests | `design/screens/F-S06.dc.html` | Designed | — |
| S07 | Request details | `design/screens/F-S07.dc.html` | Designed | — |
| S08 | Item availability (claim) | `design/screens/F-S08.dc.html` | Designed | — |
| S09 | Price quotation | `design/screens/F-S09.dc.html` | Designed | — |
| S10 | Alternative suggestion | `design/screens/F-S10.dc.html` | Designed | — |
| S11 | Order acceptance | `design/screens/F-S11.dc.html` | Designed | — |
| S12 | Order preparation | `design/screens/F-S12.dc.html` | Designed | — |
| S13 | Rider collection confirmation | `design/screens/F-S13.dc.html` | Designed | — |
| S14 | Orders | `design/screens/F-S14.dc.html` | Designed | S4-PRD #21 |
| S15 | Reply to a refund request | `design/screens/F-S15.dc.html` | Designed | S4-PRD #22 |
| S16 | Sales dashboard | `design/screens/F-S16.dc.html` | Designed | — |
| S17 | Commission breakdown | `design/screens/F-S17.dc.html` | Designed | — |
| S18 | Earnings | `design/screens/F-S18.dc.html` | Designed | — |
| S19 | Payout history | `design/screens/F-S19.dc.html` | Designed | — |
| S20 | Shop employees | `design/screens/F-S20.dc.html` | Designed | — |
| S21 | Shop settings | `design/screens/F-S21.dc.html` | Designed | — |
| S22 | Notifications | `design/screens/F-S22.dc.html` | Designed | — |
| S23 | Change payout number | `design/screens/F-S23.dc.html` | Designed | S4-PRD #23 |
| S24 | Payout paused | `design/screens/F-S24.dc.html` | Designed | S4-PRD #24 |
| S25 | Shop · Online, no requests yet | `design/screens/F-S25.dc.html` | Designed | X1 states |
| S26 | Shop · Lost connection while pricing | `design/screens/F-S26.dc.html` | Designed | X1 states |

### Rider app — Mtaani Rider (22)

| ID | Screen | Frame file | Status | Older reference |
|---|---|---|---|---|
| R01 | Rider onboarding | `design/screens/F-R01.dc.html` | Designed | — |
| R02 | Identity verification | `design/screens/F-R02.dc.html` | Designed | — |
| R03 | Rider dashboard | `design/screens/F-R03.dc.html` | Designed | — |
| R04 | Online — waiting for jobs | `design/screens/F-R04.dc.html` | Designed | — |
| R05 | Available delivery (job offer) | `design/screens/F-R05.dc.html` | Designed | — |
| R06 | Delivery accepted | `design/screens/F-R06.dc.html` | Designed | — |
| R07 | Collection route | `design/screens/F-R07.dc.html` | Designed | — |
| R08 | Multiple shop stops | `design/screens/F-R08.dc.html` | Designed | — |
| R09 | Navigation | `design/screens/F-R09.dc.html` | Designed | — |
| R10 | Shop collection verification | `design/screens/F-R10.dc.html` | Designed | — |
| R11 | Order collection summary | `design/screens/F-R11.dc.html` | Designed | — |
| R12 | Customer destination | `design/screens/F-R12.dc.html` | Designed | — |
| R13 | Live delivery tracking | `design/screens/F-R13.dc.html` | Designed | — |
| R14 | Customer OTP verification | `design/screens/F-R14.dc.html` | Designed | — |
| R15 | Proof of delivery | `design/screens/F-R15.dc.html` | Designed | — |
| R16 | Failed delivery reporting | `design/screens/F-R16.dc.html` | Designed | — |
| R17 | Earnings dashboard | `design/screens/F-R17.dc.html` | Designed | — |
| R18 | Delivery history | `design/screens/F-R18.dc.html` | Designed | — |
| R19 | Rider profile | `design/screens/F-R19.dc.html` | Designed | — |
| R20 | Support & incident reporting | `design/screens/F-R20.dc.html` | Designed | — |
| R21 | Rider · No jobs nearby | `design/screens/F-R21.dc.html` | Designed | X1 states |
| R22 | Rider · Location is off | `design/screens/F-R22.dc.html` | Designed | X1 states |

### Admin web — Mtaani Ops (21)

| ID | Screen | Frame file | Status | Older reference |
|---|---|---|---|---|
| A01 | Login | `design/screens/F-A01.dc.html` | Designed · sidebar updated | Board A1 |
| A02 | Dashboard | `design/screens/F-A02.dc.html` | Designed · sidebar updated | Board A2 |
| A03 | Orders & live deliveries | `design/screens/F-A03.dc.html` | Designed · sidebar updated | Board A3 |
| A04 | Verification | `design/screens/F-A04.dc.html` | Designed · updated for D-2/D-4 | Board A4 |
| A05 | Customers | `design/screens/F-A05.dc.html` | Designed · sidebar updated | Board A9 |
| A06 | Shops | `design/screens/F-A06.dc.html` | Designed · sidebar updated | Board A8 |
| A07 | Riders | `design/screens/F-A07.dc.html` | Designed · sidebar updated | Board A10 |
| A08 | Payments & settlements | `design/screens/F-A08.dc.html` | Designed · updated for D-2/D-4 | Board A5 |
| A09 | Support & disputes | `design/screens/F-A09.dc.html` | Designed · sidebar updated | Board A7 |
| A10 | Fraud & risk | `design/screens/F-A10.dc.html` | Designed · updated for D-2/D-4 | Board F1 |
| A11 | Investigation case | `design/screens/F-A11.dc.html` | Designed · updated for D-2/D-4 | Board F2 |
| A12 | Signals | `design/screens/F-A12.dc.html` | Designed · sidebar updated | Board F3 |
| A13 | Neighbourhoods & categories | `design/screens/F-A13.dc.html` | Designed · sidebar updated | Board A11 |
| A14 | Analytics & reports | `design/screens/F-A14.dc.html` | Designed · sidebar updated | Board A12 |
| A15 | Staff, roles & settings | `design/screens/F-A15.dc.html` | Designed · updated for D-2/D-4 | Board A6 |
| A16 | Approvals inbox | `design/screens/F-A16.dc.html` | New · AG-1 | — |
| A17 | Investigation cases | `design/screens/F-A17.dc.html` | New · AG-2 | — |
| A18 | Audit log | `design/screens/F-A18.dc.html` | New · AG-3 | — |
| A19 | Rider verification | `design/screens/F-A19.dc.html` | New · AG-4 | — |
| A20 | B2C float & reconciliation | `design/screens/F-A20.dc.html` | New · D-10 float | — |
| A21 | Funds on hold | `design/screens/F-A21.dc.html` | New · D-5 holds | — |

### Admin screens added for the approved decisions

| ID | Reached from | Connected workflow |
|---|---|---|
| A16 Approvals inbox | Sidebar (Overview); links in A08, A17, A20, A21 | Every maker-checker action: refunds above limit, hold place/release, suspend/ban, fee/commission changes, ledger corrections, verification rejects, staff role changes. Tabs: waiting for me, all pending, escalated, approved, rejected, requested by me. Status badges distinguish **Pending / Approved / Rejected / Escalated**. |
| A17 Investigation cases | Sidebar (Trust & safety); A10 KPI | Lists cases (level, subjects, opening rule, investigator, money held, status, due); rows open A11; appeals panel. |
| A18 Audit log | Sidebar (Admin); A15 "Full audit log" | Filters: date/time, administrator, action (+ action groups), account, transaction; entry detail with before/after, approval link, IP, request ID and hash-chain check; masked CSV export. |
| A19 Rider verification | A04 "Riders" chip | Per-document status, requirement, expiry and reason shown to rider; automated checks (manual where no provider); approve gated on required documents; reject needs second reviewer via A16. |
| A20 B2C float & reconciliation | Sidebar (Money) | Daraja balance vs ledger, low-balance alert, float top-up request → second approval → portal transfer + Safaricom reference → balance check → ledger entry; daily reconciliation of STK, B2C payouts, refunds and float moves. |
| A21 Funds on hold | Sidebar (Money); A10 KPI; A17 | Hold register with every field D-5 requires; detail timeline; "Request release" goes to A16. No automatic release. |

## 1.5 Pending screens (not yet designed)

Each needs a design before the slice in brackets. "Blocked by" means a business rule must be decided first (see `10-open-decisions.md`); without it, designing the screen would invent the rule.

### Customer
| ID | Screen | Blocked by | Slice |
|---|---|---|---|
| CP-1 | Typed estate / address search (from C05) | — | C |
| CP-2 | Quote expired → ask the same shops again | B-5 | C |
| CP-3 | Scheduled request confirmation (C40 "Send at 7:30 am") | B-21 | C |
| CP-4 | Saved places and M-Pesa numbers management (C38) | — | C/D |
| CP-5 | Payment failure variants: STK timeout, cancelled (1032), wrong PIN, Safaricom unreachable | — | D |
| CP-6 | Payment window expired / basket released | B-5, B-9 | D |
| CP-7 | Message rider; support chat thread | B-17, T-6 | E/F |
| CP-8 | Failed delivery — customer view | B-6 | E |
| CP-9 | Order under review (code locked, failed delivery, risk) | B-10 | E |
| CP-10 | Refund outcome / refund paid | B-6 | F |
| CP-11 | Appeal a decision | N-9 | H |
| CP-12 | Restricted-account banners (refunds paused, orders blocked) | — | H |
| CP-13 | Data export and delete account | B-14 | A/F |
| CP-14 | Terms and Privacy Policy screens | B-18 | A |
| CP-15 | Receipt PDF layout | L-4 | D |
| CP-16 | Change my phone number | — | A |

### Shop
| ID | Screen | Blocked by | Slice |
|---|---|---|---|
| SP-1 | Join an existing shop (invite acceptance, from S01) | — | B |
| SP-2 | Application pending / changes requested / rejected | — | B |
| SP-3 | Sold out after payment: choose lines (S11) | — | E |
| SP-4 | Handover problem; scan rider QR (S13) | B-10 | E |
| SP-5 | Shop paused or restricted + explain | — | H |
| SP-6 | Statement, training videos, close account (S19, S21) | — | G |
| SP-7 | Employee permission editor (S20) | — | B |
| SP-8 | Document expiry / re-upload | B-13 | B |
| SP-9 | Item removed by customer / quote not used | — | C |

### Rider
| ID | Screen | Blocked by | Slice |
|---|---|---|---|
| RP-1 | Phone sign-in in rider styling | — | A |
| RP-2 | Application pending / rejected | — | B |
| RP-3 | Job offer expired or taken | — | E |
| RP-4 | Item missing at shop (R10) | — | E |
| RP-5 | Code locked; too far from drop pin | B-10 | E |
| RP-6 | Customer has no phone with them (R14) | B-10 | E |
| RP-7 | Problem on the road; job cancelled or reassigned | B-15 | E |
| RP-8 | Cash-out, payout history, payout number change and pause | B-8 | G |
| RP-9 | Suspended from jobs + explain | — | H |
| RP-10 | SOS active; incident thread | B-16 | F |
| RP-11 | Background-location disclosure (Google Play policy) | — | E |

### Admin
| ID | Screen | Blocked by | Slice |
|---|---|---|---|
| AP-1 | Shops list (sidebar "Shops" opens a shop detail today) | — | B |
| AP-2 | Platform settings: draft → approval → publish history | — | C |
| AP-3 | Staff invite, TOTP enrolment, password reset, sessions | — | A |
| AP-4 | Risk rules & thresholds editor | N-1 | H |
| AP-5 | Explanations review (C37 replies) and appeal decision | N-9 | H |
| AP-6 | Settlement batch and payout detail; ledger adjustment form | — | G |
| AP-7 | Full order detail page (A03 has a side panel) | — | E |
| AP-8 | Coverage map editing states (A13 is static) | — | C |
| AP-9 | Data-subject requests (export/deletion) | B-14 | F |
| AP-10 | Notification and SMS templates | — | C |
| AP-11 | Admin layouts below 1440 px | — | A |

## 1.6 States

The states board designs C39–C41, S25–S26 and R21–R22. For every other screen, loading/empty/error/success follow the component-library patterns (skeleton lists, one-action empty state, "Try again" error, success toast). **Confirmation needed (N-10):** that this is acceptable instead of one designed state per screen. Copy for each state will be listed in `docs/copy/` for review.

## 1.7 Design inconsistencies — status

| # | Item | Status |
|---|---|---|
| DI-1 | Board vs frame numbering | **Resolved** (D-1) |
| DI-2 | Commission flat vs per category | **Resolved** (D-2); A08 updated |
| DI-3 | Distance charge 20 vs 25 / km | Open (B-3): shown as a pending change request APR-2044 |
| DI-4 | "Shops within 3 km" copy vs 2 km radius | Open (B-1) |
| DI-5 | Category names (Eggs & milk, Dry goods, Nyama…) | Open (B-2) |
| DI-6 | S15 "KSh 110 comes from your next payout" | Open (B-6). Under D-2/D-3 the commission is recalculated per shop, so for that sample the figure would be KSh 111, not 110. Update S15 when B-6 is decided. |
| DI-7 | Payout charge KSh 0 vs withdraw fee KSh 15 | Open (B-8) |
| DI-8 | Auto holds at High; 72 h auto-release | **Resolved** (D-4, D-5); A08, A10, A11, A15, J1 updated |
| DI-9 | Rider documents (logbook, good conduct timing) | Open (B-13); A19 marks logbook "Policy not decided" |
| DI-10 | 3-digit pickup code | Open (B-10) |
| DI-11 | Till/Paybill payouts offered in S02 | **Resolved** by D-10: S02 now offers an M-Pesa number only (owner's name). |
| DI-12 | Rider pay breakdown | Open (B-7) |
| DI-13 | Customer-selectable wait window | Open (B-5) |
| DI-14 | "Sample data" on admin frames | Noted; never hardcoded |

