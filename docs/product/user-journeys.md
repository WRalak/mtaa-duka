# 2 · User journeys

Each journey lists its steps with the screen (register IDs), the system action, and the failure paths. "SYS" = server or worker. Open decisions that affect a step are marked with their ID. Journeys J1–J7 correspond to the J1 board (renumbered to frame IDs); J8–J14 cover the admin and money workflows added by the approved decisions.

## J1 · Customer places a multi-shop request
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Customer | Signs in with phone + SMS code | C01–C04 | Supabase Auth OTP via Africa's Talking |
| 2 | Customer | Shares location or types estate | C05 (CP-1) | Coverage check (PostGIS) |
| 3 | Customer | Outside coverage → joins waitlist | C06 | `waitlist_entries`; SMS when zone goes live |
| 4 | Customer | Types a list or picks common items | C07–C10 | List parser (also offline, C41) |
| 5 | Customer | Reviews request, accept-similar, wait window | C11 | `POST /v1/orders` → `waiting_for_shops` |
| 6 | SYS | Offers each item to matching shops | — | Category + open + online + within radius; FCM high priority + SMS fallback |
**Failure paths:** area not served (C06) · offline while typing (C41, auto-send on reconnect) · no shop replies (C40; options depend on B-21).

## J2 · Shop claims, prices and suggests
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Shop | Sees request with countdown | S04, S06, S07 | Realtime `shop:{id}` |
| 2 | Shop | Claims items it has | S08 | One active claim per item (DB unique index); others see "Taken" |
| 3 | Shop | Enters prices; sees net after 8% | S09 | Hold timer (B-5); net shown = price − commission computed per D-2/D-3 |
| 4 | Shop | Suggests substitute for an item | S10 | Substitute claim → needs customer approval |
| 5 | Shop | Sends quote | S09 | Quote valid until expiry (B-5) |
**Failure paths:** claim hold expires → item re-offered (B-19) · lost connection while pricing (S26) · item already taken (S08).

## J3 · Customer reviews and approves
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Customer | Watches items being claimed | C12 | Realtime `order:{id}` |
| 2 | Customer | Sees available/unavailable items | C13 | |
| 3 | Customer | Reviews quotes per shop, removes lines | C14 | |
| 4 | Customer | Accepts or declines each swap | C15 | |
| 5 | Customer | Approves basket (fees itemised) or cancels free | C16, C17 | Approval snapshot (prices + fee config version) → `awaiting_payment` |
**Failure paths:** nobody has an item → remove or wait · quote expired (CP-2, B-5) · customer cancels (C32, reason `customer_cancelled`).

## J4 · Customer pays with M-Pesa
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Customer | Confirms M-Pesa number | C18 | STK push (Paybill, account ref = order ref), idempotent |
| 2 | Customer | Enters PIN on phone | C19 | Waits for callback; STK Query at intervals if none |
| 3 | SYS | Verifies amount, phone, reference, receipt | — | Only then `being_prepared`; ledger: payment → customer escrow |
| 4 | Customer | Sees receipt | C20 | SMS receipt |
**Failure paths:** insufficient funds / cancelled / timeout (C21, CP-5) · window expires (CP-6, B-5/B-9) · amount mismatch → `under_review`, money held under integrity policy (C22, A21) · duplicate receipt → alert, no double credit.

## J5 · Shops pack, rider collects
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Shop | Confirms paid order | S11 | Confirm timer (B-5) |
| 2 | Shop | Labels bag, marks ready | S12, S14 | |
| 3 | SYS | Offers job to riders one at a time | R05 | Offer timeout → next rider (B-15) |
| 4 | Rider | Accepts, follows route | R06–R09 | Google Maps directions (D-11) |
| 5 | Rider + Shop | Pickup code, bag label, count | R10, S13 | Both confirmations required |
| 6 | Rider | All collected → to customer | R11, R12 | `on_the_way`; customer sees rider (C23, C24, C26) |
**Failure paths:** item sold out after payment (S11 → C25: refund or re-offer) · item missing at shop (RP-4) · no rider found → cancel + refund (C32) · offer expires (RP-3).

## J6 · Delivery confirmation
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Rider | Arrives within radius | R13 | Geofence (B-10) |
| 2 | Customer | Checks items, gives 4-digit code | C26, C27 | |
| 3 | Rider | Enters code | R14 | Hash compare, ≤ 3 attempts, location vs drop pin |
| 4 | SYS | Releases escrow | — | Ledger: escrow → shop payables (net of 8%), revenue, rider pay |
| 5 | Both | Proof and rating | R15, C28 | |
**Failure paths:** code locked / too far (RP-5, CP-9) · customer unreachable (R16, CP-8) · something missing → refund request (C27 → C34).

## J7 · Refund and dispute
| # | Who | Step | Screen | System |
|---|---|---|---|---|
| 1 | Customer | Requests refund per item with reason + photo | C34 | Case + refund request |
| 2 | Shop | Agrees or explains | S15 | Contest → dispute DSP- |
| 3 | Support | Gathers evidence, records outcome | A09 | Liability per B-6 |
| 4 | Finance | Approves if above KSh 2,000 | A16 | Maker-checker (D-6) |
| 5 | SYS | Pays refund via B2C, adjusts commission | — | Ledger; commission recomputed on shop's remaining subtotal (D-2/D-3) |
| 6 | Customer | Sees outcome | C35 (CP-10) | |

## J8 · Shop verification (admin)
Shop submits documents (S02, S03) → A04 queue → reviewer checks documents and automated checks (inform only) → approve / ask for changes / reject. **Reject** creates an approval request for a second reviewer (A16). Applicant sees the result (SP-2). Shop can go online only after approval and only inside a live zone.

## J9 · Rider verification (admin, A19)
Rider submits documents (R01, R02) → A04 "Riders" → **A19**: per-document approve/reject with reason the rider sees in R02; automated checks shown as "manual" where no provider is connected (T-7). **Approve rider** is enabled only when all required documents are approved (required set: B-13). Reject → second reviewer in A16. Document expiry later raises reminders and, on expiry, blocks going online (SP-8/R19).

## J10 · Maker-checker approval (A16)
1. **Maker** starts a sensitive action (examples: refund above limit, place or release a hold, suspend/ban, fee/commission change, ledger correction, verification reject, staff role change). The action is not carried out; an approval request is created with its payload, reason and required approver role.
2. Request appears in A16 **Pending** for people holding the required role, never for the maker.
3. **Checker** reviews the details and checks and records a decision note: **Approve** (action executes atomically, ledger/audit written) or **Reject** (maker told why).
4. If not decided by its due time (N-3), it becomes **Escalated** and moves to a Super admin.
5. Every step is in the audit log (A18).

## J11 · Payout destination change (shop or rider)
S23 (owner enters new number → code to owner's registered phone) → change goes to verification (A06, approval `payout_destination.verify`, maker-checker in A16) → until verified, payouts to that payee fail the "destination verified" settlement check and wait (S24) — **not a hold** (I-1) → once verified, the next settlement pays. If there is credible evidence of takeover, impersonation or unauthorised access, the affected payout is held automatically (D-16 condition 3) and a case opens. "I didn't make this change" (S24) opens a case.

## J12 · Hold and release (A21)
| Trigger | Placed by | Then |
|---|---|---|
| Verified evidence of a D-16 condition (payment-integrity failure, account compromise, payout-destination compromise, coordinated fraud, legal instruction) | System, automatically, after `evaluateAutoHold` passes | Fraud staff notified; case opened/linked (A17); human review |
| Any other reason (e.g. High alert under investigation) | Staff, with a second approver (A16) | Case reference required |
A risk score alone never places a hold. Release or any other outcome is requested by one authorised person and approved by another (A16). **Never automatic, never on a timer.**

## J13 · Settlement run
Daily schedule (shops then riders; times are config). For each payee: delivered/eligible orders → ledger payable → checks (eligible, amount matches ledger, payout details verified, no open dispute/risk review, no hold) → B2C → result callback → ledger. Failed/timeout → status query → retry. Ineligible payees are skipped with the reason recorded. Shown in A08 (operations), S18/S19 and R17 (payees).

## J14 · B2C float management and reconciliation (A20)
1. Monitor: Daraja balance vs ledger; cover vs the 7-day forecast and the next 48 h of approved payouts → OK / Warning (< 30%) / Critical (< 15% or 48 h not covered).
2. Finance operator requests a top-up with amount, source (bank settlement account), destination (B2C float), reason and evidence.
3. A **separate** finance approver approves in A16.
4. Authorised signatory makes the bank transfer through the agreed Safaricom/bank process and records the reference.
5. Balance check confirms → ledger entry → complete. Nothing is automated.
6. Daily statement imports (Paybill, B2C, bank) and reconciliation of callbacks, orders, statements, bank settlements, payouts and the ledger; unmatched, duplicated, delayed and failed items go to Finance. A payout counts only when result callback and statement agree.

## J15 · Fraud investigation
Rule fires (score + reasons) → alert in A10 → triage: dismiss with reason or open case (A17) → evidence and signals (A11, A12) → contact people; affected user can explain (C37) → decision with proportionate outcome; suspend/ban need a second approver (A16) → user told and given appeal route (CP-11) → appeal reviewed by someone other than the original investigator (N-9) → rule tuned if false positive.
