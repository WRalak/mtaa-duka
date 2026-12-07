# 6 · Financial workflows (payment flow)

Applies D-2, D-3, D-5, D-6, D-10, D-14, D-16, D-17, D-18. Ledger accounts and posting rules are in `docs/database/database-requirements.md` §2.7. Every movement is a balanced, append-only journal entry; corrections are new approved entries.

## 6.0 Production gate (D-17)
**No real money moves until two things are formally resolved:** the written Kenyan legal assessment of the collection/holding/payout model (L-1) and the Safaricom account and settlement arrangements (S-1…S-5). Until then:
- `payments.mode = sandbox` (config). The domain function `effectivePaymentsMode` refuses `production` unless both sign-off references are recorded; recording them is itself a maker-checker config change.
- Daraja calls go to the sandbox; B2C payouts and refunds are sandbox only; the admin shows "Payments: sandbox only".
- The escrow model below is the **proposed** design. If counsel requires a different structure (licensed PSP collecting on Mtaani's behalf, a trust account, different timing), this document and the ledger change before production.

## 6.1 Principles
1. **Money is only "received" when Daraja confirms it** (callback or status query) with the exact amount, phone and reference. Pressing "Pay" changes nothing in the ledger.
2. **A successful API request is never proof of a payout.** A payout counts as paid only when its B2C result callback and the B2C statement agree.
3. **Proposed escrow until delivery** (subject to L-1): customer money sits in `customer_escrow[order]` until the delivery code is verified.
4. **One rounding function** everywhere: `roundHalfUpKsh` (integer maths). Payable, commission and payout amounts are whole shillings (DB CHECK).
5. **No client writes money.** Only the API's ledger service posts entries, and only through named posting rules.
6. **No automated money movement without approval.** Workers never release holds, move float or pay out outside an approved, scheduled settlement.
7. **Maker-checker** for every sensitive financial action (§6.10).

## 6.2 Collection (Paybill STK Push)
| Step | Actor | Detail |
|---|---|---|
| 1 | Customer | Approves basket (C16) → approval snapshot with total |
| 2 | API | Payment intent (amount = snapshot total, phone, account ref = order ref, idempotency key) → STK Push |
| 3 | Daraja → API | Callback stored raw, then processed by a queue job keyed by CheckoutRequestID |
| 4 | API | Checks: intent open; result code 0; amount = intent amount; phone matches; receipt number unused |
| 5 | Ledger | `payment_received`: Dr `mpesa_collection` / Cr `customer_escrow[order]` |
| 6 | Order | `awaiting_payment → being_prepared` |
No callback → status query at +45 s, +2 min, +5 min, then daily reconciliation.

**Exceptions**
| Case | Ledger | Order | Hold? |
|---|---|---|---|
| Amount ≠ intent | `payment_unmatched`: Dr `mpesa_collection` / Cr `unapplied_receipts` | `under_review` (`amount_mismatch`) | **No** — unapplied receipt awaiting an approved resolution (I-2). Hold only with evidence of tampering/duplicate processing (D-16 condition 1). |
| Receipt number already used | Raw callback stored; no posting | unchanged | Alert R-09; automatic hold if provider records confirm duplicate processing |
| Callback for unknown or expired intent | `payment_unmatched` | unchanged | No; resolved by Finance in A08/A20 |
Resolution (refund, or apply to the order once the difference is paid — B-9) is an approved action.

## 6.3 Commission (D-2, D-3)
- **Base:** each shop sub-order's **eligible goods subtotal** = Σ approved price × supplied quantity for lines the customer accepted and the shop supplied, minus refunded lines. Substitutes count at their approved price.
- **Excluded:** delivery fee, distance charge, service fee.
- **Rate:** `commission.rate_bp = 800` (8%), global, pilot. Changing it is a maker-checker config change; the rate in force is snapshotted on each allocation.
- **Calculation:** per allocation, `commission = roundHalfUpKsh(subtotal × rate)` — never summed from per-line roundings. Implemented and tested in `apps/api/src/modules/ledger/commission.ts + packages/shared-utils/src/money.ts`.
- **Traceability:** each allocation stores subtotal, rate, commission and config version; every recalculation is recorded in `allocation_commission_history`.

**Worked example — MT-48213 (matches A08):**
| Shop | Goods subtotal | 8% exact | Commission (half up) | Owed to shop |
|---|---|---|---|---|
| Mama Wanjiku Greens | 180 | 14.40 | 14 | 166 |
| Kileleshwa Mini Mart | 820 | 65.60 | 66 | 754 |
| Juma Butchery | 750 | 60.00 | 60 | 690 |
| Pro Gas Kileleshwa | 1,150 | 92.00 | 92 | 1,058 |
| **Total** | **2,900** | | **232** | **2,668** |
Customer paid 3,150 = goods 2,900 + delivery 220 + service fee 30 (fee values are design placeholders, B-3).

## 6.4 Delivery confirmed → escrow release
`escrow_release_on_delivery`: Dr `customer_escrow` 3,150 / Cr `shop_payable[…]` 166 + 754 + 690 + 1,058, `rev_commission` 232, `rev_service_fee` 30, `rev_delivery_fee` 220.
`rider_pay_accrued`: Dr `exp_rider_pay` / Cr `rider_payable[rider]` (formula B-7).

## 6.5 Refunds
| Situation | Mechanics | Open rule |
|---|---|---|
| Item not supplied before delivery | Line removed before release; `item_refund_pre_delivery`: Dr `customer_escrow` / Cr `customer_refund_payable`; commission computed on the reduced subtotal | Refund vs re-offer choice and timer — B-6 |
| After delivery, shop liable | Subtotal reduced; commission recomputed half up; `refund_shop_liable`: Dr `shop_payable` (refund − reversal) + Dr `rev_commission` (reversal) / Cr `customer_refund_payable` | Gross or net liability — B-6 |
| After delivery, Mtaani liable | `refund_platform_liable`: Dr `exp_goodwill_refunds` / Cr `customer_refund_payable` | B-6 |
| Paying the refund | B2C to the paying number (sandbox until D-17 gate); `refund_paid` only after result + statement agree | — |
**Example (S15 sample):** subtotal 180 → commission 14; tomatoes 120 refunded, shop liable → new subtotal 60 → commission 5 → reversal 9 → shop payable −111 (S15 shows 110; DI-6). Tested in `money.test.ts`.

## 6.6 Settlement (M-Pesa B2C)
| Check (all must pass, recorded per payout) | Source |
|---|---|
| Orders delivered / eligible | allocations, delivery jobs |
| Amount equals ledger payable | `account_balances` |
| Payout destination verified (owner-confirmed, staff-verified) | `payout_destinations.status = verified` |
| No open dispute or risk review on the payee | refunds, cases |
| No active hold on this payout | `fund_holds` |
| Enough B2C float for the batch | latest balance snapshot (§6.8) |
| Above minimum payout (design: KSh 100, B-8) | config |
Payees that fail a check are **skipped with the reason recorded** and considered again in the next run. Then `payout_initiated` (Dr payable / Cr `payout_in_transit`) → B2C (`OriginatorConversationID` = payout id) → **result callback** → statement match → `payout_succeeded` (Dr in-transit / Cr `b2c_float`); failure → `payout_failed` reverses initiation; timeout → status query. Charges: `mpesa_charge` (who bears them: B-8).

## 6.7 Payout destination changes
New number → code to the owner's registered phone → the change goes to **verification** (approval action `payout_destination.verify`, maker-checker, A16). Until verified, payouts to that payee fail the "destination verified" check and wait — **this is not a hold** (I-1). If there is credible evidence of takeover, impersonation or unauthorised access, an automatic hold is placed on the affected payout (D-16 condition 3). "I didn't make this change" (S24) opens a case.

## 6.8 B2C float management (D-18)
| Control | Detail |
|---|---|
| Inputs | Daraja Account Balance (B2C float); 7-day payout forecast from approved payables and recent volumes; approved payouts due in the next 48 h |
| Levels | **Warning** below 30% of the 7-day forecast · **Critical** below 15%, or unable to cover the next 48 h of approved payouts. Config `float.thresholds`; implemented in `apps/api/src/modules/settlements/float.service.ts` |
| Monitoring | Balance snapshot on a schedule and before every batch; compared with the ledger `b2c_float` balance; any difference raises an integrity alert and pauses the batch for Finance |
| Top-up request | Finance operator records amount, **source** (Mtaani bank settlement account), **destination** (B2C float), reason, **supporting evidence** (forecast, bank balance, A20 snapshot) |
| Approval | A **separate** authorised finance approver approves in A16; the requester can never approve |
| Execution | Authorised signatory makes the bank transfer through the process agreed with Safaricom and the bank; records the reference and time |
| Confirmation | Balance check shows the increase → `float_topup_confirmed`: Dr `b2c_float` / Cr `bank_settlement` |
| Automation | None moves money. Workers only measure, forecast and alert |

**Proposed money route (needs Safaricom/bank confirmation, S-1, S-2):** customers pay the Paybill → collections reconciled against orders and references → funds settle to Mtaani's bank account per the agreed arrangement (`paybill_settlement`: Dr `bank_settlement` / Cr `mpesa_collection`) → approved bank transfer replenishes the B2C float → B2C payouts. **We do not assume Paybill funds can move directly into the B2C float.**

## 6.9 Statements and reconciliation (A20)
Daily imports of statements from the available Safaricom and bank channels (S-3); automated matching where an approved API exists.
| Source | Compared with | Flags |
|---|---|---|
| Payment callbacks | Orders and payment intents | unmatched, duplicated, delayed |
| Paybill statement | Callbacks and ledger | unmatched, duplicated, delayed |
| Bank settlement statement | Paybill statement | unmatched, delayed |
| B2C statement + result callbacks | Payouts and refunds | unmatched, duplicated, delayed, failed |
| Float top-ups | Bank statement + balance snapshots | unconfirmed |
| Internal ledger | All of the above; Σ lines = 0 per entry | any difference = incident |
Each exception is resolved with a new approved entry or linked to a case. Nothing is edited. A confirmed provider-record conflict suggesting tampering or duplicate processing places an automatic hold on the affected transaction (D-16 condition 1).

## 6.10 Maker-checker matrix (financial)
| Action | Maker | Checker | Screen |
|---|---|---|---|
| Refund ≤ KSh 2,000 | Support / Ops / Finance / Super admin | — (single, audited) | A09, A08 |
| Refund > KSh 2,000 | Support / Ops | Finance manager | A16 |
| Verify new payout number | Ops | Finance manager | A06 → A16 |
| Place a manual hold | Fraud / Finance / Super admin | Finance manager or Super admin | A21 → A16 |
| Release or other hold outcome | Ops / Fraud / Finance | Finance manager or Super admin | A21 → A16 |
| Commission or fee change | Ops / Finance | Finance manager or Super admin | A13/A15 → A16 |
| Ledger correction | Finance | Finance manager or Super admin | A16 |
| Float top-up | Finance operator | **Another** finance manager | A20 → A16 |
| Payments mode / sign-off refs | Super admin | Finance manager | A15 → A16 |
| Run / retry settlement | Finance / Super admin | — (system checks per payee) | A08 |
The rule "maker ≠ checker" is enforced in the domain (`checkDecision`), in the API (`SELF_APPROVAL_FORBIDDEN`) and by a database CHECK — all tested. Roles per action are the working policy (`checkerRoles`), to be confirmed under B-11. Float top-ups require at least two finance-authorised people (A-7).

## 6.11 Not decided (no rule invented)
B-3 fee values, B-6 refund liability, B-7 rider pay, B-8 withdrawals/charges/minimum, B-9 payment-difference handling, N-5 negative balances, L-1 escrow/regulatory model, L-4 tax treatment, S-1…S-5 Safaricom arrangements.
