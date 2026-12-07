# 10 · Unresolved decisions

Everything still undecided, kept separate from the approved direction (`docs/decisions/DECISION_REGISTER.md`). Legal/Safaricom items (L-*, S-*) and owner inputs (A-*) are tracked in the register §0.3–0.4; interpretations to confirm are in §0.5. Nothing here has been assumed in the specs or designs; where a screen shows a value, it is marked "pilot · not final" or "policy not decided". IDs are stable.

## 10.1 Resolved (see decisions log)
B-3 (commission part) → D-2 · B-4 → D-3 · B-12 → D-4/D-5/D-16 · B-11 (principle) → D-6 · T-1 → D-9 · T-3, T-4 → D-10 · T-5 → D-11 · T-9 → D-12/D-21 (files awaited, A-1) · T-2 → D-13 (review in progress) · **N-1 → D-16** · **N-4 thresholds and approval process → D-18** (route and statement channels now S-1…S-3) · **N-11 → D-20** · **N-12 → D-19** · B-8 payout method part → D-10.

## 10.2 Business decisions still open

| ID | Decision | Design shows / context | Recommendation | Blocks |
|---|---|---|---|---|
| B-1 | **Partly decided (P-1, 2026-12-07): city Nairobi; areas are admin-configured polygons.** Still open: which neighbourhood(s) and their boundary polygons (X-4); radius copy (C05 says 3 km, config 2 km) | Kileleshwa in designs (sample only) | Supply the approved GeoJSON per neighbourhood; ops enters it in admin and requests activation | Going live |
| B-2 | **Partly decided (K-4, K-5):** launch list set. Still open: per-category rules and names ("Eggs & milk", "Dry goods" → which launch category); hardware and electronics (on A13, not in the launch list) stay off; pharmacy waits on L-6 | 8 categories on A13 | Map A13 names to the six; confirm rules | B, C |
| B-3 | Delivery fee, distance charge (20 or 25/km), free distance, service fee | 130 + 30/extra pickup + 20/km over 2 km; service 30; A16 shows a pending change to 25 | Confirm values | C, D |
| B-5 | Timeouts: request window and customer options, claim hold, quote validity, shop confirm after payment, payment window; what happens when each expires | 10 min / 3 min / 15 min / 2 min / ~10 min | Confirm, plus expiry outcomes | C, D, E |
| B-6 | Cancellation & refund policy: cancel after payment? refund-request window after delivery; who pays if no rider after packing; shop liability gross or net of commission | C25 auto-refund after 5 min; S15 implies net | Decide each | E, F |
| B-7 | Rider pay formula and frequency (base, per pickup, per km, waiting time, bonuses, failed-trip pay) | KSh 190 sample; bonuses in R17 | Config formula; bonuses later | E, G |
| B-8 | On-demand withdrawals and fees; minimum payout; who bears B2C charges | Withdraw KSh 15; min KSh 100; S17 shows KSh 0 charges to payee | Scheduled payouts only for pilot; Mtaani bears charges | G |
| B-9 | Payment mismatch handling (pay the difference by second STK?); manual Paybill (C2B) payments accepted? | C22 | STK only; difference by second STK | D |
| B-10 | Proof rules: pickup code length (3 vs 4), QR, delivery distance threshold, customer without phone, photo requirement | 3-digit pickup; 4-digit delivery; 150 m | 4-digit pickup; accuracy-adjusted threshold | E |
| B-11 | Confirm the A15 permission matrix as policy, refund limit (KSh 2,000) and approver roles per action (`docs/payments/PAYMENT_ARCHITECTURE.md` §6.10) | A15 | Adopt as drafted | A, F, G, H |
| B-13 | Rider required documents (logbook/owner letter? good conduct at sign-up or within 30 days?); shop payout-limit tiers (KSh 50,000/day after permit) | R01, R02, S03, S22; A19 marks logbook "policy not decided" | Decide required set | B |
| B-14 | **Partly decided (P-3): deletion with a 30-day grace period, export, kept categories.** Still open: the legal retention period for each kept category (X-1), and periods for GPS, KYC images, chats and closed cases | Proposals in `docs/legal/DATA_RETENTION.md` | Counsel to confirm each period | Final retention schedule |
| B-15 | Rider selection and routing; batching | One offer at a time, 30 s | Sequential offers, no batching | E |
| B-16 | Emergency/SOS handling team and hours | R20 | Name owner | F |
| B-17 | Support channels and hours | Chat/WhatsApp/Call, 7 am–10 pm | In-app thread + phone | F |
| B-18 | **Partly decided (P-4): product name Mtaani; drafts written.** Still open: registered legal entity name (X-2; the designs' "MTAANI LTD" is not used), STK payee name, counsel approval of Terms and Privacy (X-3) | Drafts in `shared/legal`, served with a draft banner | Owner to confirm the entity; counsel to review the drafts | Publishing legal text; Slice D payee name |
| B-19 | Re-offer rules after a claim expires | C12 | Exclude expiring shop; max 2 rounds | C |
| B-20 | Gas refill vs cylinder exchange as variants | C15 | Variants chosen by customer | C |
| B-21 | Ordering hours; scheduled requests (C40) in pilot? | 6:30 am–9:30 pm | Confirm | C |

## 10.3 New decisions arising from the approved direction

| ID | Decision | Why it is needed | Recommendation | Blocks |
|---|---|---|---|---|
| N-2 | Who may request and approve each hold release, float top-up and ledger correction | A16/A21/A20 show Finance manager or Super admin | As in `06` §6.10 | D, G, H |
| N-3 | SLAs: alert triage, case decision, approval due times; escalation chain when overdue | D-5 forbids auto-release, so overdue items must escalate | Approvals 4 h, Critical cases 72 h; overdue → Super admin (escalate, never release) | A, H |
| N-4 | Float operations still open: who the bank signatories are, and the top-up amount policy | D-18 sets thresholds and approvals; route needs S-1/S-2 | Name signatories (A-7) | D, G |
| N-5 | Negative shop balances after shop-liable refunds: carry to next settlement? limit? | S15 says "comes from your next payout" | Carry forward; flag if unpaid after N settlements | F, G |
| N-9 | Appeal window (A11 shows 14 days) and who reviews appeals | Fairness requirement | 14 days; reviewer ≠ original investigator | H |
| N-10 | Accept component-library states (skeleton/empty/error/success) for screens without a designed state | Only 6 state screens designed | Accept; copy reviewed per screen | all |

## 10.4 Legal and regulatory (for counsel / DPO)

See the decision register §0.3 for the full L-* and S-* list. **L-1 is launch-blocking** (D-17).

| ID | Question | Why |
|---|---|---|
| L-1 | Does holding customer money until delivery and then paying shops and riders require authorisation under Kenya's National Payment System framework, or a trust/escrow arrangement with a bank? | The escrow model (D-14) holds third-party funds |
| L-2 | ODPC registration as controller/processor; DPO appointment | KDPA |
| L-3 | Lawful basis for cross-border transfer to the chosen region; whether any processing must stay in Kenya; consent for sensitive (biometric) data | `docs/security/hosting-data-protection.md` §9.3 |
| L-4 | Tax: VAT on commission, service fee and delivery fee; eTIMS e-invoicing and receipt requirements; withholding on payouts | May add ledger accounts and receipt content |
| L-5 | Consent texts for identity documents, selfies, location and device data | C03, C05, S03, R02 |

## 10.5 Technical decisions still open

| ID | Decision | Recommendation |
|---|---|---|
| T-2 | Hosting region: Frankfurt vs Singapore (review in `09`) | Decide after measurements and legal review |
| T-6 | Masked calls/messages between rider, customer, shop | Africa's Talking voice if budget allows |
| T-7 | KYC vendor for selfie match and ID checks, or manual only for pilot | Manual for pilot (A19 already shows "Manual · no provider connected") |
| T-8 | iOS in pilot scope | Android only; keep iOS buildable |
| T-10 | Email provider (staff invites, password reset, reports) | Any reputable provider; needs domain DNS |
| T-11 | Observability (errors, traces, logs) | Sentry + hosted logs |
| T-12 | Ownership of accounts: Supabase org, Safaricom Daraja org, Google Cloud (Maps billing), Firebase, Expo/EAS, Play Console, domain | Owned by the business; engineers invited |
| T-13 | Device fingerprinting method and disclosure | Hashed device + install IDs; disclosed in Privacy Policy |
| T-14 | List parser approach | Rule-based for pilot |
| T-15 | Admin hardening beyond TOTP (IP allowlist, device trust) | TOTP + rate limits for pilot |
| T-16 | Google Maps: which APIs (Geocoding, Directions, Distance Matrix, Maps SDK), billing caps, key restrictions | Server-side keys for geocoding/distance; restricted Android keys for SDK; budget alerts |
| T-17 | Satoshi font files (owner to supply) | — |

## 10.6 New questions from Phase 0
| ID | Question | Recommendation |
|---|---|---|
| N-14 | Confirm interpretations I-1…I-3 in the register §0.5 (payout change and amount mismatch are not holds) | Confirm |
| N-15 | Two finance-authorised people are needed for float top-ups (separate approver); is a Super admin an acceptable fallback approver? | No — keep two finance people (A-7) |

## 10.7 Rules raised by the Slice A designs
| ID | Question | Screens | Recommendation |
|---|---|---|---|
| N-16 (pilot assumption adopted, register §0.2) | Changing a customer's phone number: allowed while an order is in progress? Must the old number confirm, or only be notified by SMS? Do saved M-Pesa numbers change? | C42–C43 | Block during active orders; SMS notice to old number; M-Pesa numbers unchanged |
| N-17 (pilot assumption adopted, register §0.2) | Staff invites: link expiry; does granting a staff role need a second approver? | A22–A23 | 72 h expiry; yes for Super admin and Finance roles |
| N-18 (pilot assumption adopted, register §0.2) | Staff passwords: minimum length; reset-link expiry; sign out other sessions on reset | A23, A25 | 12 characters + leaked-password check; 30 min links; yes |
| N-19 (pilot assumption adopted, register §0.2) | Authenticator reset by a Super admin: needs a second approver? | A24, A26 | Yes (maker-checker) |
| N-20 | Which admin pages each staff role can see (beyond Staff/Roles = Super admin) | all admin | Derive from the A15 matrix once confirmed (B-11) |
| N-21 (**decided 2026-12-07 → M-1**) | Contribution margin for pilot reporting: definition given by the owner; method in `docs/product/contribution-margin.md`. Interpretation confirmed (M-1a–M-1e). Still open: actual M-Pesa charges and SMS tariff/invoices; rider pay (B-7) | A14 | Finance to supply rate sources |
| N-22 | Shop staff invitation: how long an invitation stays valid; can the owner resend or cancel it | S31, S36 | Not proposed — owner to decide |
| N-23 | Can one person work at more than one shop at the same time | S36 | Not proposed — owner to decide |
| N-24 | Maximum number of people per shop | S36 | Not proposed — owner to decide |
| N-25 | Rejected shop or rider applications: waiting period before applying again (with N-9 appeals) | S34, R30 | Not proposed — owner to decide |
| N-26 | Rider application review time promise (shops: "under 24 hours" is on approved S03) | R29 | Not proposed — owner to decide |

N-13 (NativeWind) is closed: adopted with the repository structure (ADR 0001).
