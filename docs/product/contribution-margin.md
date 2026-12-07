# Contribution margin — pilot reporting method

Status: **definition approved by the owner (2026-12-07, M-1); interpretation points confirmed (M-1a–M-1d).**
Rates are not supplied yet and rider pay is pending B-7. Reporting is built in Slice I (A14 Analytics & reports).
Nothing here is implemented yet.

## 1. Definition (owner's words)

> Contribution Margin = Platform Revenue − Variable Operating Costs.

**Included:** shop commissions, delivery fees retained, customer service fee retained, rider payments, M-Pesa charges,
SMS costs, refunds and compensation, delivery subsidies and promotions.
**Excluded:** fixed overheads (salaries, office, hosting, software subscriptions, marketing that is not tied to an
order, legal and audit fees), and **taxes collected on behalf of the government** (M-1c).

**Required views:** per order, as a percentage, per category, per service area.
**Requirement:** transparent and configurable.

## 2. Components

Every figure carries its source and, where a rate was used, the rate version, so anyone can trace it to the records
behind it.

| # | Line | Sign | Source | When the source is missing |
|---|---|---|---|---|
| R1 | Shop commission | + | `shop_allocations.commission_minor` after final settlement (refunds reflected, D-2) | — (always recorded) |
| R2 | Delivery fee retained by Mtaani — the **full** delivery fee charged to the customer (M-1b) | + | the order's delivery fee as charged | — |
| R3 | Customer service fee retained by Mtaani (M-1c) | + | the order's service fee as charged | — |
| C1 | Rider payments for the order (M-1b) | − | rider earnings ledger lines for the job | **pending B-7** — no figure is used (§3) |
| C2 | M-Pesa charges | − | actual Daraja charges on the payment, refund and payout (B2C) records | configured rate (§5), labelled *estimated* |
| C3 | SMS costs | − | messages sent for the order (OTP, status, delivery code) × the provider's invoiced cost | configured tariff (§5), labelled *estimated* |
| C4 | Refunds and compensation borne by Mtaani | − | refund and goodwill ledger lines **not** recovered from a shop or rider | — |
| C5 | Delivery subsidies and promotions funded by Mtaani | − | discount and fee-waiver ledger lines funded by the platform | — |

- **No double count (M-1b).** The full delivery fee is revenue (R2). Rider payments are a cost (C1), subtracted once.
  No "net delivery fee" line is subtracted again.
- **Taxes (M-1c).** Revenue lines R1–R3 are taken net of any tax Mtaani collects on behalf of the government. Which
  taxes apply is for the accountant to confirm; this method only requires that such amounts are recorded separately
  and never counted as revenue.

```
Platform revenue          = R1 + R2 + R3                      (net of taxes collected for the government)
Variable operating costs  = C1 + C2 + C3 + C4 + C5
Contribution margin (KSh) = Platform revenue − Variable operating costs
Contribution margin (%)   = Contribution margin ÷ Platform revenue × 100   (shown as "—" when revenue is 0)
```

Money is integer shillings (minor units, as everywhere else). Percentages are rounded to one decimal place for display
only; sums use the unrounded amounts.

## 3. Rider pay (pending B-7)

- Until B-7 sets the rider pay rules and real rider earnings records exist, C1 is shown as **pending B-7**.
- No invented or estimated rider payment figure is used anywhere.
- Every margin figure that lacks C1 is labelled **"incomplete — excludes rider pay (B-7)"**. Such figures are never
  presented as the final contribution margin.
- Once real rider earnings records exist, C1 uses them directly; no rate is needed.

## 4. Views

| View | How it is built |
|---|---|
| **Per order** | One row per completed or failed order showing every line above. Each line is marked *actual* or *estimated*, and C1 *pending* where it applies. |
| **Per category** | **Directly measured:** commission (R1) and item-level refunds (C4) go to their own category. **Apportioned** (M-1d): order-level lines (R2, R3, C1, C2, C3, and C5 when not item-specific) are split by each category's share of the order's goods total. Apportioned amounts are labelled *apportioned*, shown separately from directly measured amounts, and the original order-level amounts stay visible beside them. |
| **Per service area** | Sum of per-order rows by the order's delivery service area (P1 `service_areas`). Also per area per week for the pilot report (K-9). |
| **Period totals** | Sum of per-order rows by order completion date (East Africa Time). Refunds and compensation paid later are added to the original order, and the period report shows a "late adjustments" line so totals never change silently. |

Failed and cancelled orders are included: their costs (SMS, M-Pesa reversal charges, compensation) are real variable
costs, often with no revenue.

## 5. Rates (M-1a)

**No rate is invented or hardcoded.** Actual charges come first: M-Pesa charges as recorded on each transaction, and
SMS costs from the provider's invoices or tariff. A configured rate is used only where an actual figure is not on the
record.

Each rate is a platform setting, changed through the existing maker-checker approval with audit. Each version
records:

| Field | Meaning |
|---|---|
| value | the rate or tiered table |
| effective from / to | dates the version applies to (EAT) |
| source | the document it came from: Safaricom tariff or contract, SMS provider invoice or tariff (reference and date) |
| status | **provisional** until verified against actual charges or invoices, then **verified** |
| proposed by / approved by | maker-checker record |

| Key | Meaning |
|---|---|
| `cm.mpesa.c2b_charge` | Charge Mtaani bears on a customer STK payment, if any |
| `cm.mpesa.b2c_charge` | Charge per payout or refund sent by B2C (tiered by amount) |
| `cm.sms.cost_per_message_minor` | Cost of one SMS |

- **None has a value yet.** While a rate is empty, the line that needs it is shown as *missing*, never as zero.
- A figure that used a provisional rate is labelled *estimated (provisional rate)*. Totals show the estimated part
  separately ("of which estimated: KSh …").
- Reports state which rate version and source each figure used.

## 6. Transparency rules

- Every report figure opens to the per-order rows behind it; every per-order line links to its source record.
- Labels:
  - *actual*, *estimated (provisional rate)*, *missing*, *pending B-7*;
  - *apportioned* for category splits.
- No input is ever filled with a guess.
- Fixed overheads and taxes collected for the government never enter the calculation.

## 7. Still open

| ID | What is needed | Owner |
|---|---|---|
| M-1a (inputs) | Safaricom M-Pesa charges applicable to Mtaani's accounts; the SMS provider's tariff or invoices | Finance |
| B-7 | Rider pay rules — C1 stays pending until then | Owner |
| — | Which taxes Mtaani collects on behalf of the government, and on which lines | Accountant |
