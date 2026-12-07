# Screen register (final inventory)

The single list of screen identifiers (D-1). Use these IDs in tickets, commits, tests and design comments.

- **Canonical IDs:** `C01–C43` customer, `S01–S26` shop, `R01–R24` rider, `A01–A26` admin = **119 designed screens**, plus layout specs `A16-1024` and `A16-390` (AP-11).
- **Source:** `docs/design/screens/F-<ID>.dc.html`, mirrored on the design canvas (claude.ai/artifact/Wi2M2iFURrrTYbFd9Hoytb, page "0 · Clickable flow", version 48).
- **Older numbering** on the boards (N1, J1, Z1, C7-PRD, S4-PRD, A*/F* boards) is historical. Where a board gives a number, it is listed below as "older reference"; it must not be used in new work.
- **New IDs:** new screens take the next free number in their app (next: C50, S38, R31, A31). An ID is never reused, even if a screen is deleted.
- **Pending screens** (§1.5) have placeholder IDs (`CP-`, `SP-`, `RP-`, `AP-`). They get a real ID when they are designed.

### Status legend
| Column | Values |
|---|---|
| Design status | *Designed* · *Designed · updated for D-x* · *New* · *Not designed* · *In design* · *Awaiting approval* |
| Implementation | *Not started* · *Navigation shell only* (route exists and shows "not built yet"; no feature UI) · *In progress* · *Built* · *Built & accepted* |

**Rule (D-19):** a slice starts only when every screen it needs is *Designed* and approved. No feature ships with an improvised screen.

## 1.1–1.4 Designed screens

### Customer app — Mtaani (49)

| ID | Screen | Frame file | Design status | Older reference | Implementation |
|---|---|---|---|---|---|
| C01 | Splash | `docs/design/screens/F-C01.dc.html` | Designed | — | Built (slice A) |
| C02 | Onboarding | `docs/design/screens/F-C02.dc.html` | Designed | — | Built (slice A) |
| C03 | Phone number | `docs/design/screens/F-C03.dc.html` | Designed | — | Built (slice A) |
| C04 | OTP verification | `docs/design/screens/F-C04.dc.html` | Designed | — | Built (slice A) |
| C05 | Location permission | `docs/design/screens/F-C05.dc.html` | Designed | — | Built (slice A) |
| C06 | Area not served yet | `docs/design/screens/F-C06.dc.html` | Designed | Board C7-PRD #31 | Built (P1) · shown from Home when outside every active area; neighbourhood name and map held back (register §0.2) |
| C07 | Home | `docs/design/screens/F-C07.dc.html` | Designed | — | Navigation shell only |
| C08 | Search & shopping request | `docs/design/screens/F-C08.dc.html` | Designed | — | Not started |
| C09 | Shopping categories | `docs/design/screens/F-C09.dc.html` | Designed | — | Not started |
| C10 | Common shopping items | `docs/design/screens/F-C10.dc.html` | Designed | — | Not started |
| C11 | Request summary | `docs/design/screens/F-C11.dc.html` | Designed | — | Not started |
| C12 | Shop responses (claiming) | `docs/design/screens/F-C12.dc.html` | Designed | — | Not started |
| C13 | Available & unavailable items | `docs/design/screens/F-C13.dc.html` | Designed | — | Not started |
| C14 | Shop quotations | `docs/design/screens/F-C14.dc.html` | Designed | — | Not started |
| C15 | Alternative suggestion | `docs/design/screens/F-C15.dc.html` | Designed | — | Not started |
| C16 | Combined order summary | `docs/design/screens/F-C16.dc.html` | Designed | — | Not started |
| C17 | Delivery address | `docs/design/screens/F-C17.dc.html` | Designed | — | Not started |
| C18 | M-Pesa checkout | `docs/design/screens/F-C18.dc.html` | Designed | — | Not started |
| C19 | Payment processing | `docs/design/screens/F-C19.dc.html` | Designed | — | Not started |
| C20 | Payment confirmation | `docs/design/screens/F-C20.dc.html` | Designed | — | Not started |
| C21 | Error · Payment didn’t go through | `docs/design/screens/F-C21.dc.html` | Designed | — | Not started |
| C22 | Payment being checked | `docs/design/screens/F-C22.dc.html` | Designed | C7-PRD #33 | Not started |
| C23 | Order tracking | `docs/design/screens/F-C23.dc.html` | Designed | — | Not started |
| C24 | Multiple shop collection | `docs/design/screens/F-C24.dc.html` | Designed | — | Not started |
| C25 | Item can’t be supplied after payment | `docs/design/screens/F-C25.dc.html` | Designed | C7-PRD #34 | Not started |
| C26 | Rider tracking | `docs/design/screens/F-C26.dc.html` | Designed | — | Not started |
| C27 | Delivery confirmation | `docs/design/screens/F-C27.dc.html` | Designed | — | Not started |
| C28 | Ratings & reviews | `docs/design/screens/F-C28.dc.html` | Designed | — | Not started |
| C29 | Order history | `docs/design/screens/F-C29.dc.html` | Designed | — | Navigation shell only |
| C30 | Order details | `docs/design/screens/F-C30.dc.html` | Designed | — | Not started |
| C31 | Reorder | `docs/design/screens/F-C31.dc.html` | Designed | — | Not started |
| C32 | Order states & cancellation | `docs/design/screens/F-C32.dc.html` | Designed | C7-PRD #32 | Not started |
| C33 | Customer support | `docs/design/screens/F-C33.dc.html` | Designed | — | Navigation shell only |
| C34 | Refund request | `docs/design/screens/F-C34.dc.html` | Designed | — | Not started |
| C35 | Support case created | `docs/design/screens/F-C35.dc.html` | Designed | C7-PRD #36 | Not started |
| C36 | Notifications | `docs/design/screens/F-C36.dc.html` | Designed | C7-PRD #35 | Not started |
| C37 | Account check — explain | `docs/design/screens/F-C37.dc.html` | Designed | C7-PRD #37 | Not started |
| C38 | Profile & settings | `docs/design/screens/F-C38.dc.html` | Designed | — | Built (slice A) |
| C39 | Customer · Loading on slow data | `docs/design/screens/F-C39.dc.html` | Designed | X1 states | Not started |
| C40 | Customer · No shop replied | `docs/design/screens/F-C40.dc.html` | Designed | X1 states | Not started |
| C41 | Customer · Offline | `docs/design/screens/F-C41.dc.html` | Designed | X1 states | Not started |
| C42 | Change phone number | `docs/design/screens/F-C42.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was CP-16 | — | Built (slice A) |
| C43 | Confirm new number | `docs/design/screens/F-C43.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was CP-16 | — | Built (slice A) |
| C44 | Privacy & my data | `docs/design/screens/F-C44.dc.html` | Awaiting approval · P1 · CP-13 | — | Built (P1) · `me/privacy.tsx` |
| C45 | Delete account — confirm | `docs/design/screens/F-C45.dc.html` | Awaiting approval · P1 · CP-13 | — | Built (P1) · same screen |
| C46 | Deletion scheduled | `docs/design/screens/F-C46.dc.html` | Awaiting approval · P1 · CP-13 | — | Built (P1) · same screen |
| C47 | Terms & Privacy Policy reader (shared by all three apps) | `docs/design/screens/F-C47.dc.html` | Awaiting approval · P1 · CP-14 | — | Built (P1) · `legal.tsx` in each app |
| C48 | Update required | `docs/design/screens/F-C48.dc.html` | Awaiting approval · P1 · CP-17 | — | Built (P1) · `ReleaseGate` in `@mtaani/auth` |
| C49 | Update available (optional, shared by all three apps) | `docs/design/screens/F-C49.dc.html` | Awaiting approval · P1 · H-8 | — | Built (P1) · `ReleaseGate` |

### Shop app — Mtaani Duka (37)

| ID | Screen | Frame file | Design status | Older reference | Implementation |
|---|---|---|---|---|---|
| S01 | Shop onboarding | `docs/design/screens/F-S01.dc.html` | Designed | — | Built (slice A) |
| S02 | Business registration | `docs/design/screens/F-S02.dc.html` | Designed · updated for D-10 | — | Not started |
| S03 | Document verification | `docs/design/screens/F-S03.dc.html` | Designed | — | Not started |
| S04 | Shop dashboard | `docs/design/screens/F-S04.dc.html` | Designed | — | Navigation shell only |
| S05 | Online / offline | `docs/design/screens/F-S05.dc.html` | Designed | — | Not started |
| S06 | Incoming requests | `docs/design/screens/F-S06.dc.html` | Designed | — | Not started |
| S07 | Request details | `docs/design/screens/F-S07.dc.html` | Designed | — | Not started |
| S08 | Item availability (claim) | `docs/design/screens/F-S08.dc.html` | Designed | — | Not started |
| S09 | Price quotation | `docs/design/screens/F-S09.dc.html` | Designed | — | Not started |
| S10 | Alternative suggestion | `docs/design/screens/F-S10.dc.html` | Designed | — | Not started |
| S11 | Order acceptance | `docs/design/screens/F-S11.dc.html` | Designed | — | Not started |
| S12 | Order preparation | `docs/design/screens/F-S12.dc.html` | Designed | — | Not started |
| S13 | Rider collection confirmation | `docs/design/screens/F-S13.dc.html` | Designed | — | Not started |
| S14 | Orders | `docs/design/screens/F-S14.dc.html` | Designed | S4-PRD #21 | Navigation shell only |
| S15 | Reply to a refund request | `docs/design/screens/F-S15.dc.html` | Designed | S4-PRD #22 | Not started |
| S16 | Sales dashboard | `docs/design/screens/F-S16.dc.html` | Designed | — | Navigation shell only |
| S17 | Commission breakdown | `docs/design/screens/F-S17.dc.html` | Designed | — | Not started |
| S18 | Earnings | `docs/design/screens/F-S18.dc.html` | Designed | — | Not started |
| S19 | Payout history | `docs/design/screens/F-S19.dc.html` | Designed | — | Not started |
| S20 | Shop employees | `docs/design/screens/F-S20.dc.html` | Designed | — | Not started |
| S21 | Shop settings | `docs/design/screens/F-S21.dc.html` | Designed | — | Navigation shell only |
| S22 | Notifications | `docs/design/screens/F-S22.dc.html` | Designed | — | Not started |
| S23 | Change payout number | `docs/design/screens/F-S23.dc.html` | Designed | S4-PRD #23 | Not started |
| S24 | Payout paused | `docs/design/screens/F-S24.dc.html` | Designed | S4-PRD #24 | Not started |
| S25 | Shop · Online, no requests yet | `docs/design/screens/F-S25.dc.html` | Designed | X1 states | Not started |
| S26 | Shop · Lost connection while pricing | `docs/design/screens/F-S26.dc.html` | Designed | X1 states | Not started |
| S27 | Privacy & my data | `docs/design/screens/F-S27.dc.html` | Awaiting approval · P1 · CP-13 (shop) | — | Built (P1) · `shop/privacy.tsx`, reached from the S21 tab |
| S28 | Delete account — confirm | `docs/design/screens/F-S28.dc.html` | Awaiting approval · P1 · CP-13 (shop) | — | Built (P1) |
| S29 | Deletion scheduled | `docs/design/screens/F-S29.dc.html` | Awaiting approval · P1 · CP-13 (shop) | — | Built (P1) |
| S30 | Update required | `docs/design/screens/F-S30.dc.html` | Awaiting approval · P1 · SP-10 | — | Built (P1) · `ReleaseGate` |
| S31 | Join a shop — invitation | `docs/design/screens/F-S31.dc.html` | Awaiting approval · Slice B · SP-1 | — | Not started |
| S32 | Application in review | `docs/design/screens/F-S32.dc.html` | Awaiting approval · Slice B · SP-2 | — | Not started |
| S33 | Application — changes requested | `docs/design/screens/F-S33.dc.html` | Awaiting approval · Slice B · SP-2 | — | Not started |
| S34 | Application — not approved | `docs/design/screens/F-S34.dc.html` | Awaiting approval · Slice B · SP-2 | — | Not started |
| S35 | Person — permissions | `docs/design/screens/F-S35.dc.html` | Awaiting approval · Slice B · SP-7 | — | Not started |
| S36 | Add a person (invite) | `docs/design/screens/F-S36.dc.html` | Awaiting approval · Slice B · SP-7 | — | Not started |
| S37 | Shop documents — expiring / re-upload | `docs/design/screens/F-S37.dc.html` | Awaiting approval · Slice B · SP-8 | — | Not started |

### Rider app — Mtaani Rider (30)

| ID | Screen | Frame file | Design status | Older reference | Implementation |
|---|---|---|---|---|---|
| R01 | Rider onboarding | `docs/design/screens/F-R01.dc.html` | Designed | — | Built (slice A) |
| R02 | Identity verification | `docs/design/screens/F-R02.dc.html` | Designed | — | Not started |
| R03 | Rider dashboard | `docs/design/screens/F-R03.dc.html` | Designed | — | Navigation shell only |
| R04 | Online — waiting for jobs | `docs/design/screens/F-R04.dc.html` | Designed | — | Not started |
| R05 | Available delivery (job offer) | `docs/design/screens/F-R05.dc.html` | Designed | — | Not started |
| R06 | Delivery accepted | `docs/design/screens/F-R06.dc.html` | Designed | — | Not started |
| R07 | Collection route | `docs/design/screens/F-R07.dc.html` | Designed | — | Not started |
| R08 | Multiple shop stops | `docs/design/screens/F-R08.dc.html` | Designed | — | Not started |
| R09 | Navigation | `docs/design/screens/F-R09.dc.html` | Designed | — | Not started |
| R10 | Shop collection verification | `docs/design/screens/F-R10.dc.html` | Designed | — | Not started |
| R11 | Order collection summary | `docs/design/screens/F-R11.dc.html` | Designed | — | Not started |
| R12 | Customer destination | `docs/design/screens/F-R12.dc.html` | Designed | — | Not started |
| R13 | Live delivery tracking | `docs/design/screens/F-R13.dc.html` | Designed | — | Not started |
| R14 | Customer OTP verification | `docs/design/screens/F-R14.dc.html` | Designed | — | Not started |
| R15 | Proof of delivery | `docs/design/screens/F-R15.dc.html` | Designed | — | Not started |
| R16 | Failed delivery reporting | `docs/design/screens/F-R16.dc.html` | Designed | — | Not started |
| R17 | Earnings dashboard | `docs/design/screens/F-R17.dc.html` | Designed | — | Navigation shell only |
| R18 | Delivery history | `docs/design/screens/F-R18.dc.html` | Designed | — | Not started |
| R19 | Rider profile | `docs/design/screens/F-R19.dc.html` | Designed | — | Navigation shell only |
| R20 | Support & incident reporting | `docs/design/screens/F-R20.dc.html` | Designed | — | Not started |
| R21 | Rider · No jobs nearby | `docs/design/screens/F-R21.dc.html` | Designed | X1 states | Not started |
| R22 | Rider · Location is off | `docs/design/screens/F-R22.dc.html` | Designed | X1 states | Not started |
| R23 | Rider phone sign-in | `docs/design/screens/F-R23.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was RP-1 | — | Built (slice A) |
| R24 | Rider code verification | `docs/design/screens/F-R24.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was RP-1 | — | Built (slice A) |
| R25 | Privacy & my data | `docs/design/screens/F-R25.dc.html` | Awaiting approval · P1 · CP-13 (rider) | — | Built (P1) · `me/privacy.tsx`, reached from the R19 tab |
| R26 | Delete account — confirm | `docs/design/screens/F-R26.dc.html` | Awaiting approval · P1 · CP-13 (rider) | — | Built (P1) |
| R27 | Deletion scheduled | `docs/design/screens/F-R27.dc.html` | Awaiting approval · P1 · CP-13 (rider) | — | Built (P1) |
| R28 | Update required (waits until the current job ends) | `docs/design/screens/F-R28.dc.html` | Awaiting approval · P1 · RP-12 | — | Built (P1) · `ReleaseGate` with `holdUpdateWhile` (no jobs exist until Slice E) |
| R29 | Application in review | `docs/design/screens/F-R29.dc.html` | Awaiting approval · Slice B · RP-2 | — | Not started |
| R30 | Application — not approved | `docs/design/screens/F-R30.dc.html` | Awaiting approval · Slice B · RP-2 | — | Not started |

### Admin web — Mtaani Ops (30)

| ID | Screen | Frame file | Design status | Older reference | Implementation |
|---|---|---|---|---|---|
| A01 | Login | `docs/design/screens/F-A01.dc.html` | Designed · sidebar updated | Board A1 | Built (slice A) |
| A02 | Dashboard | `docs/design/screens/F-A02.dc.html` | Designed · sidebar updated | Board A2 | Navigation shell only |
| A03 | Orders & live deliveries | `docs/design/screens/F-A03.dc.html` | Designed · sidebar updated | Board A3 | Navigation shell only |
| A04 | Verification | `docs/design/screens/F-A04.dc.html` | Designed · updated for D-2/D-4 | Board A4 | Navigation shell only |
| A05 | Customers | `docs/design/screens/F-A05.dc.html` | Designed · sidebar updated | Board A9 | Navigation shell only |
| A06 | Shops | `docs/design/screens/F-A06.dc.html` | Designed · sidebar updated | Board A8 | Navigation shell only |
| A07 | Riders | `docs/design/screens/F-A07.dc.html` | Designed · sidebar updated | Board A10 | Navigation shell only |
| A08 | Payments & settlements | `docs/design/screens/F-A08.dc.html` | Designed · updated for D-2/D-4 | Board A5 | Navigation shell only |
| A09 | Support & disputes | `docs/design/screens/F-A09.dc.html` | Designed · sidebar updated | Board A7 | Navigation shell only |
| A10 | Fraud & risk | `docs/design/screens/F-A10.dc.html` | Designed · updated for D-2/D-4 | Board F1 | Navigation shell only |
| A11 | Investigation case | `docs/design/screens/F-A11.dc.html` | Designed · updated for D-2/D-4 | Board F2 | Navigation shell only |
| A12 | Signals | `docs/design/screens/F-A12.dc.html` | Designed · sidebar updated | Board F3 | Navigation shell only |
| A13 | Neighbourhoods & categories | `docs/design/screens/F-A13.dc.html` | Designed · sidebar updated | Board A11 | Neighbourhoods: built (P1) as A27; categories: navigation shell only |
| A14 | Analytics & reports | `docs/design/screens/F-A14.dc.html` | Designed · sidebar updated | Board A12 | Navigation shell only |
| A15 | Staff, roles & settings | `docs/design/screens/F-A15.dc.html` | Designed · updated for D-2/D-4 | Board A6 | Navigation shell only |
| A16 | Approvals inbox | `docs/design/screens/F-A16.dc.html` | New · AG-1 | — | Built (slice A) |
| A17 | Investigation cases | `docs/design/screens/F-A17.dc.html` | New · AG-2 | — | Navigation shell only |
| A18 | Audit log | `docs/design/screens/F-A18.dc.html` | New · AG-3 | — | Built (slice A) |
| A19 | Rider verification | `docs/design/screens/F-A19.dc.html` | New · AG-4 | — | Navigation shell only |
| A20 | B2C float & reconciliation | `docs/design/screens/F-A20.dc.html` | New · D-10 float | — | Navigation shell only |
| A21 | Funds on hold | `docs/design/screens/F-A21.dc.html` | New · D-5 holds | — | Navigation shell only |
| A22 | Invite staff | `docs/design/screens/F-A22.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was AP-3 | — | Built (slice A) |
| A23 | Accept invite | `docs/design/screens/F-A23.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was AP-3 | — | Built (slice A) |
| A24 | Set up authenticator | `docs/design/screens/F-A24.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was AP-3 | — | Built (slice A) |
| A25 | Reset password | `docs/design/screens/F-A25.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was AP-3 | — | Built (slice A) |
| A26 | My security | `docs/design/screens/F-A26.dc.html` | Built on the owner’s instruction (slice A); formal design approval to record · was AP-3 | — | Built (slice A) |
| A27 | Service areas (Nairobi neighbourhoods) | `docs/design/screens/F-A27.dc.html` | Awaiting approval · P1 · AP-8, B-1 | — | Built (P1) · `/neighbourhoods` (approved A13 sidebar entry); GeoJSON paste/upload, map drawing waits for A-9 |
| A28 | App versions | `docs/design/screens/F-A28.dc.html` | Awaiting approval · P1 · H-8 | — | Built (P1) · `/releases` |
| A29 | Privacy requests | `docs/design/screens/F-A29.dc.html` | Awaiting approval · P1 · AP-9 | — | Built (P1) · `/privacy-requests` |
| A30 | Shops list | `docs/design/screens/F-A30.dc.html` | Awaiting approval · Slice B · AP-1 | — | Not started |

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

Each needs a design before the slice in brackets. "Blocked by" means a business rule must be decided first (see `docs/decisions/open-decisions.md`); without it, designing the screen would invent the rule.

### Customer
| ID | Screen | Blocked by | Slice | Design status | Implementation |
|---|---|---|---|---|---|
| CP-1 | Typed estate / address search (from C05) | — | C | Not designed | Not started |
| CP-2 | Quote expired → ask the same shops again | B-5 | C | Not designed | Not started |
| CP-3 | Scheduled request confirmation (C40 "Send at 7:30 am") | B-21 | C | Not designed | Not started |
| CP-4 | Saved places and M-Pesa numbers management (C38) | — | C/D | Not designed | Not started |
| CP-5 | Payment failure variants: STK timeout, cancelled (1032), wrong PIN, Safaricom unreachable | — | D | Not designed | Not started |
| CP-6 | Payment window expired / basket released | B-5, B-9 | D | Not designed | Not started |
| CP-7 | Message rider; support chat thread | B-17, T-6 | E/F | Not designed | Not started |
| CP-8 | Failed delivery — customer view | B-6 | E | Not designed | Not started |
| CP-9 | Order under review (code locked, failed delivery, risk) | B-10 | E | Not designed | Not started |
| CP-10 | Refund outcome / refund paid | B-6 | F | Not designed | Not started |
| CP-11 | Appeal a decision | N-9 | H | Not designed | Not started |
| CP-12 | Restricted-account banners (refunds paused, orders blocked) | — | H | Not designed | Not started |
| CP-13 | Data export and delete account | B-14 (periods: X-1) | P1 | Designed as C44–C46 (awaiting approval) | Built (P1) |
| CP-14 | Terms and Privacy Policy screens | B-18 (entity X-2, approval X-3) | P1 | Designed as C47 (awaiting approval) | Built (P1), draft text |
| CP-15 | Receipt PDF layout | L-4 | D | Not designed | Not started |
| CP-16 | Change my phone number | — | A | Designed as C42–C43 (awaiting approval) | — |
| CP-17 | Update required (below the app's minimum supported version): explain, open the store, retry | H-8 | P1 | Designed as C48 (+ C49 optional update), awaiting approval | Built (P1); gate off until a policy is approved in A28 |

### Shop
| ID | Screen | Blocked by | Slice | Design status | Implementation |
|---|---|---|---|---|---|
| SP-1 | Join an existing shop (invite acceptance, from S01) | — | B | Designed as S31 (awaiting approval) | Not started |
| SP-2 | Application pending / changes requested / rejected | — | B | Designed as S32–S34 (awaiting approval) | Not started |
| SP-3 | Sold out after payment: choose lines (S11) | — | E | Not designed | Not started |
| SP-4 | Handover problem; scan rider QR (S13) | B-10 | E | Not designed | Not started |
| SP-5 | Shop paused or restricted + explain | — | H | Not designed | Not started |
| SP-6 | Statement, training videos, close account (S19, S21) | — | G | Not designed | Not started |
| SP-7 | Employee permission editor (S20) | — | B | Designed as S35–S36 (awaiting approval) | Not started |
| SP-8 | Document expiry / re-upload | B-13 | B | Designed as S37 (awaiting approval) | Not started |
| SP-9 | Item removed by customer / quote not used | — | C | Not designed | Not started |
| SP-10 | Update required (same as CP-17, shop app) | H-8 | P1 | Designed as S30 (awaiting approval) | Built (P1) |

### Rider
| ID | Screen | Blocked by | Slice | Design status | Implementation |
|---|---|---|---|---|---|
| RP-1 | Phone sign-in in rider styling | — | A | Designed as R23–R24 (awaiting approval) | — |
| RP-2 | Application pending / rejected | — | B | Designed as R29–R30 (awaiting approval) | Not started |
| RP-3 | Job offer expired or taken | — | E | Not designed | Not started |
| RP-4 | Item missing at shop (R10) | — | E | Not designed | Not started |
| RP-5 | Code locked; too far from drop pin | B-10 | E | Not designed | Not started |
| RP-6 | Customer has no phone with them (R14) | B-10 | E | Not designed | Not started |
| RP-7 | Problem on the road; job cancelled or reassigned | B-15 | E | Not designed | Not started |
| RP-8 | Cash-out, payout history, payout number change and pause | B-8 | G | Not designed | Not started |
| RP-9 | Suspended from jobs + explain | — | H | Not designed | Not started |
| RP-10 | SOS active; incident thread | B-16 | F | Not designed | Not started |
| RP-11 | Background-location disclosure (Google Play policy) | — | E | Not designed | Not started |
| RP-12 | Update required (same as CP-17, rider app; must not interrupt a job in progress) | H-8 | P1 | Designed as R28 (awaiting approval) | Built (P1) |

### Admin
| ID | Screen | Blocked by | Slice | Design status | Implementation |
|---|---|---|---|---|---|
| AP-1 | Shops list (sidebar "Shops" opens a shop detail today) | — | B | Designed as A30 (awaiting approval) | Not started |
| AP-2 | Platform settings: draft → approval → publish history | — | C | Not designed | Not started |
| AP-3 | Staff invite, TOTP enrolment, password reset, sessions | N-17, N-18, N-19 | A | Designed as A22–A26 (built, slice A) | — |
| AP-4 | Risk rules & thresholds editor | N-1 | H | Not designed | Not started |
| AP-5 | Explanations review (C37 replies) and appeal decision | N-9 | H | Not designed | Not started |
| AP-6 | Settlement batch and payout detail; ledger adjustment form | — | G | Not designed | Not started |
| AP-7 | Full order detail page (A03 has a side panel) | — | E | Not designed | Not started |
| AP-8 | Coverage map editing states (A13 is static) | A-9 for map drawing | P1 | Designed as A27 (awaiting approval) | Built (P1) with GeoJSON input |
| AP-9 | Data-subject requests (export/deletion) | B-14 | P1 | Designed as A29 (awaiting approval) | Built (P1) |
| AP-10 | Notification and SMS templates | — | C | Not designed | Not started |
| AP-11 | Admin layouts below 1440 px | — | A | Designed as layout specs A16-1024, A16-390 (awaiting approval) | — |

## 1.6 Slice A design status

All Slice A screens are designed (canvas version 48):

| Screens | Covers | Rules still open (shown as `[N-xx]` placeholders on the frames) |
|---|---|---|
| R23–R24 | Rider phone sign-in and code | — |
| C42–C43 | Change phone number | **N-16** orders in progress, old-number confirmation/notice, M-Pesa numbers |
| A22 | Invite staff (role, region, permissions preview, pending invites) | **N-17** invite expiry; second approver for granting a role |
| A23–A24 | Accept invite, create password, set up authenticator | **N-17**, **N-18** password minimum length; **N-19** second approver for authenticator resets |
| A25 | Reset password | **N-18** reset-link expiry; sign out other sessions on reset |
| A26 | My security (sessions, sign-in history, password, authenticator) | — |
| A16-1024, A16-390 | Admin below 1440 px: icon rail, stacked detail, phone drawer and cards | — |
| CP-13, CP-14 | Data export/delete; Terms & Privacy | Unblocked by the P1 decisions (register §0.8); designed as C44–C47 in P1 |

**Implementation (2026-12-01):** built on the owner's instruction to proceed, with N-16…N-19 adopted as pilot assumptions (register §0.2).

| Screens | Built | Notes |
|---|---|---|
| C01–C04 | `customer/app/(auth)`, shared `shared/auth/src` | Splash while the keystore session loads; Supabase phone code; 60 s resend; 3 wrong codes → 10 min wait |
| C05 | `customer/app/location.tsx` | Foreground permission only; map and shop count arrive with slice C; "Type my estate" opens CP-1 placeholder |
| C38 | `customer/app/(tabs)/me` | Data saver and SMS updates saved via API; other rows marked "Soon" until their slices |
| C42–C43 | `me/phone.tsx`, `me/phone-code.tsx` | API check → Supabase `phone_change` code → API complete (old-number SMS, audit) |
| R01, R23–R24 | `rider/app/(auth)` | R02 documents follow in slice B |
| S01 + phone/code | `shop/app/(auth)` | S02–S03 registration follows in slice B |
| A01, A16, A18, A22–A26 | `admin` | Email + password + TOTP (AAL2) |

CP-13/CP-14 were built in P1 (below).

## 1.6a P1 design status (2026-12-07)

Designed and built on the owner's P1 instruction ("proceed with designs for all the listed screens"). **None of these
frames is approved yet**; each carries an "Awaiting approval · P1" badge. Placeholders in square brackets mark values
that are not decided (boundary, fees, entity name, retention periods) — nothing is invented.

| Frames | Covers | External dependency |
|---|---|---|
| C44–C46, S27–S29, R25–R27 | Privacy & my data, delete (30-day grace), scheduled + cancel, export | X-1 retention periods |
| C47 | Terms & Privacy reader, draft banner | X-2 entity name, X-3 counsel approval |
| C48–C49, S30, R28 | Update required; optional update | — (gate off until a policy is set) |
| A27–A29 | Service areas, app versions, privacy requests | X-4 boundary |

## 1.6b Slice B design status (2026-12-07)

Designed on the owner's instruction ("You are authorised to start designing … SP-1, SP-2, SP-7, SP-8, RP-2, AP-1").
**Not approved and not implemented**; each frame carries an "Awaiting approval · Slice B" badge. Review pack:
[slice-b-design-review.md](../design/slice-b-design-review.md).

| Frames | Covers | Open decisions shown as `[…]` on the frames |
|---|---|---|
| S31 | SP-1 join a shop by invitation | N-22 invitation expiry |
| S32–S34 | SP-2 in review, changes requested, not approved | N-9 appeal, N-25 re-application wait, X-1 KYC image retention, A-12 WhatsApp |
| S35–S36 | SP-7 person permissions, add a person | B-11 further permissions, N-23 one person in several shops, N-24 people per shop |
| S37 | SP-8 document expiring / re-upload | B-13 effect of expiry, reminder lead time |
| R29–R30 | RP-2 rider in review, not approved | B-13 required documents, N-26 rider review time, N-9, N-25, X-1 |
| A30 | AP-1 shops list | B-11 who sees it; L-6 pharmacy |

## 1.7 States

The states board designs C39–C41, S25–S26 and R21–R22. For every other screen, loading/empty/error/success follow the component-library patterns (skeleton lists, one-action empty state, "Try again" error, success toast). **Confirmation needed (N-10):** that this is acceptable instead of one designed state per screen. Copy for each state will be listed in `docs/copy/` for review.

## 1.8 Design inconsistencies — status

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

