# 6 · Financial workflows

Applies D-2, D-3, D-5, D-6, D-10 and D-14. Ledger accounts and posting rules are defined in `03-database-requirements.md` §3.7. Every movement below is a balanced, append-only journal entry; corrections are new approved entries.

## 6.1 Principles
1. **Money is only "received" when Daraja confirms it** (callback or STK Query/Transaction Status), with the exact amount, phone and reference. A customer pressing "Pay" changes nothing in the ledger.
2. **Escrow until delivery.** Customer money sits in `customer_escrow[order]` until the delivery code is verified.
3. **One rounding function** everywhere: `roundHalfUpKsh` (integer maths: `floor((subtotal_ksh × rate_bp + 5000) / 10000)`). Payable, commission and payout amounts are whole shillings (DB CHECK).
4. **No client writes money.** Mobile apps and the admin UI call API actions; only the API's ledger service posts entries, and only through named posting rules.
5. **Maker-checker** for every sensitive financial action (§6.10).

## 6.2 Collection (Paybill STK Push)
| Step | Actor | Detail |
|---|---|---|
| 1 | Customer | Approves basket (C16) → approval snapshot `v` with total |
| 2 | API | Creates payment intent (amount = snapshot total, phone, account ref = order ref) with idempotency key; sends STK Push |
| 3 | Daraja → API | Callback stored raw, then processed by a queue job keyed by CheckoutRequestID |
| 4 | API | Checks: intent exists and is open; ResultCode 0; amount = intent amount; phone matches; receipt number unused |
| 5 | Ledger | `payment_received`: Dr `mpesa_collection` / Cr `customer_escrow[order]` |
| 6 | Order | `awaiting_payment → being_prepared` |
If no callback: STK Query at +45 s, +2 min, +5 min, then the daily reconciliation. Result codes map to plain messages (C21 and CP-5).

**Integrity cases (automatic hold, D-4c):**
| Case | Ledger | Order | Hold |
|---|---|---|---|
| Amount ≠ intent | `payment_unmatched`: Dr `mpesa_collection` / Cr `unmatched_receipts` | `under_review` (`amount_mismatch`) | Integrity hold on the received amount (A21) |
| Receipt number already used | Raw callback stored; no posting | unchanged | Integrity alert R-09 |
| Callback for unknown intent / late after expiry | `payment_unmatched` | unchanged | Integrity hold; Finance resolves in A08/A20 |
Resolution (refund, or apply to the order after the customer pays the difference — B-9) is an approved action (A16).

## 6.3 Commission (D-2, D-3)
- **Base:** each shop sub-order's (allocation's) **eligible goods subtotal** = Σ approved price × supplied quantity for lines accepted by the customer and supplied, minus refunded lines. Substitutes count at their approved price.
- **Excluded:** delivery fee, distance charge, service fee.
- **Rate:** `commission.rate_bp` = 800 (8%), global, pilot. Changing it is a config change with Finance approval (A16) and audit; the rate in force is snapshotted on each allocation so later changes never alter past orders.
- **Calculation:** per allocation, `commission = roundHalfUpKsh(subtotal × rate)`; never summed from per-line roundings.
- **Traceability:** each allocation stores subtotal, rate, commission and the config version; the order money record (A08) shows them line by line.

**Worked example — MT-48213 (matches A08):**
| Shop | Goods subtotal | 8% exact | Commission (half up) | Owed to shop |
|---|---|---|---|---|
| Mama Wanjiku Greens | 180 | 14.40 | 14 | 166 |
| Kileleshwa Mini Mart | 820 | 65.60 | 66 | 754 |
| Juma Butchery | 750 | 60.00 | 60 | 690 |
| Pro Gas Kileleshwa | 1,150 | 92.00 | 92 | 1,058 |
| **Total** | **2,900** | | **232** | **2,668** |
Customer paid 3,150 = goods 2,900 + delivery 220 (130 + 3 × 30 extra pickups, ≤ 2 km) + service fee 30. Fee values are pilot config (B-3).

## 6.4 Delivery confirmed → escrow release
`escrow_release_on_delivery` (one entry): Dr `customer_escrow` 3,150 / Cr `shop_payable[…]` 166 + 754 + 690 + 1,058, `rev_commission` 232, `rev_service_fee` 30, `rev_delivery_fee` 220.
`rider_pay_accrued`: Dr `exp_rider_pay` / Cr `rider_payable[rider]` (amount per B-7 formula; 190 in the sample).
Only after this are shop and rider amounts eligible for settlement.

## 6.5 Refunds
| Situation | Mechanics | Open rule |
|---|---|---|
| Item not supplied **before** delivery (shop sold out, missing at pickup) | Line removed from the allocation before release; `item_refund_pre_delivery`: Dr `customer_escrow` / Cr `customer_refund_payable`; commission is computed on the reduced subtotal at release | Choice of refund vs re-offer and its timer (C25) — B-6 |
| Refund **after** delivery, shop liable | Allocation subtotal reduced; commission recomputed (half up) on the new subtotal; `refund_shop_liable`: Dr `shop_payable` (refund − commission reversal) + Dr `rev_commission` (reversal) / Cr `customer_refund_payable` | Whether the shop bears gross or net — B-6 |
| Refund after delivery, Mtaani liable (goodwill) | `refund_platform_liable`: Dr `exp_goodwill_refunds` / Cr `customer_refund_payable`; shop payable and commission unchanged | B-6 |
| Payout of the refund | B2C to the paying number; `refund_paid`: Dr `customer_refund_payable` / Cr `mpesa_disbursement` | — |

**Example (S15 sample):** Mama Wanjiku subtotal 180 → commission 14. Tomatoes 120 refunded, shop liable → new subtotal 60 → commission 5 (4.8 half up) → reversal 9 → shop payable reduced by **111**, revenue reduced by 9, customer refunded 120. (S15 shows 110; see DI-6.)

Approval: refunds up to KSh 2,000 by Customer Support; above that Finance approval in A16 (A15 matrix, B-11). If a shop's payable becomes negative after a refund, the balance carries into its next settlement (as S15 describes) — confirm (N-5).

## 6.6 Settlement (shops and riders, M-Pesa B2C)
Scheduled job per payee type (times are config; designs show 9 pm shops, 10 pm riders).
| Check (all must pass, recorded per payout) | Source |
|---|---|
| Orders delivered / eligible | allocations, delivery jobs |
| Amount equals ledger payable | `account_balances` |
| Payout details verified (owner-confirmed M-Pesa number) | `payout_destinations.status = verified` |
| No open dispute or risk review on the payee | refunds, cases |
| No active hold | `fund_holds` |
| Above minimum payout (design: KSh 100, B-8) | config |
Then `payout_initiated` (Dr payable / Cr `payout_in_transit`) → B2C with `OriginatorConversationID` = payout id → result: `payout_succeeded` (Dr in-transit / Cr `mpesa_disbursement`) or `payout_failed` (reverses initiation) → retry policy; timeout → Transaction Status query. B2C charges: `mpesa_charge` (Dr `exp_mpesa_charges`); who bears them is B-8 (S17 shows the payee pays nothing).

## 6.7 Payout detail changes
New number → owner code on registered phone → **automatic hold** on that payee's payouts (D-4b) → staff verification → release requested and approved by different people (A21 → A16). "I didn't make this change" keeps the hold and opens a case.

## 6.8 B2C float (D-10)
| Control | Detail |
|---|---|
| Balance monitoring | Daraja Account Balance query on a schedule and before each settlement batch; snapshot stored; compared with `mpesa_disbursement` ledger balance |
| Alerts | Below low-balance level (N-4); not enough for the next batch; any ledger-vs-Daraja difference (integrity hold on the batch, D-4c) |
| Replenishment | Finance requests (amount, reason) → second approver (A16) → authorised signatory transfers (method N-4) and enters Safaricom reference → balance check confirms → `treasury_float_move`: Dr `mpesa_disbursement` / Cr `mpesa_collection` |
| Screen | A20 |

## 6.9 Reconciliation
Daily (and on demand from A20):
| Stream | Compare | Typical differences | Resolution |
|---|---|---|---|
| STK collections | Safaricom transactions vs `mpesa_transactions` + intents | unmatched, late callback, mismatch | Link to intent, refund, or hold (approved) |
| B2C payouts | Safaricom vs `payouts` | failed, result pending, duplicate | Reverse via `payout_failed`, Transaction Status query, alert |
| B2C refunds | Safaricom vs `refund_requests` | as above | as above |
| Float moves | Balance snapshots vs `treasury_float_move` entries | transfer done but not recorded | Record with approval |
| Ledger integrity | Σ lines = 0 per entry; account balances recomputed | any | Incident; never edited |
How the Safaricom side is obtained (Transaction Status API per item, organisation portal statement export, or both) is N-4.

## 6.10 Maker-checker matrix (financial)
| Action | Maker | Checker | Screen |
|---|---|---|---|
| Refund ≤ KSh 2,000 | Support / Ops / Finance / Super admin | — (single, audited) | A09, A08 |
| Refund > KSh 2,000 | Support / Ops | Finance manager | A16 |
| Place a manual hold | Fraud / Finance / Super admin | Another of Finance / Super admin | A21 → A16 |
| Release any hold | Ops / Fraud / Finance | Finance manager or Super admin (not the maker) | A21 → A16 |
| Commission or fee change | Ops / Finance | Finance manager (Super admin if maker is Finance) | A13/A15 → A16 |
| Ledger correction | Finance | Super admin or another Finance manager | A16 |
| Float top-up | Finance | Super admin | A20 → A16 |
| Run / retry settlement | Finance / Super admin | — (system checks per payee) | A08 |
Roles and limits come from the A15 matrix; the exact approver roles are confirmed in B-11/N-2. The API rejects any decision where checker = maker (`SELF_APPROVAL_FORBIDDEN`).

## 6.11 Not decided (no rule invented)
B-3 fee values, B-6 refund liability, B-7 rider pay, B-8 withdrawals and charges, B-9 payment-difference handling, N-4 float method and thresholds, N-5 negative balances, L-1 escrow/regulatory status, L-4 VAT/eTIMS treatment of commission and fees (may add a VAT payable account to the chart).
