# Contribution margin — pilot reporting method

Status: **definition approved by the owner (2026-12-07, M-1); interpretation points confirmed (M-1a–M-1d).**
Rates are supplied by the owner through environment variables (M-1a) and are not set yet; rider pay is pending B-7.
The calculation is implemented (`backend/src/modules/reporting/`); the report screens and data feed are Slice I (A14).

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

## 5. Rates (M-1a) — environment variables

**No rate is invented or hardcoded, and none is set in the admin dashboard.**
- **Who supplies them:** the owner, per environment, as backend environment variables. The full list and format are
  in [ENVIRONMENT_VARIABLES.md](../development/ENVIRONMENT_VARIABLES.md#contribution-margin-rates).
- **What wins:** actual charges come first — M-Pesa charges recorded on each transaction, and SMS invoice amounts.
  A rate is used only where a record has no actual figure.

| Variable | Line |
|---|---|
| `CM_MPESA_COLLECTION_FEES` | C2, customer payments (tiered) |
| `CM_MPESA_PAYOUT_FEES` | C2, payouts and refunds (tiered; shared by order share of each transfer) |
| `CM_SMS_UNIT_COST` | C3 |
| `CM_OTHER_PROVIDER_FEES_PER_ORDER` | other per-order provider costs, if any are declared |
| `CM_RATES_SOURCE`, `CM_RATES_EFFECTIVE_FROM` | where the rates came from and from when they apply (required once any rate is set) |
| `CM_RATES_STATUS` | `provisional` until verified against actual charges or invoices, then `verified` |

**Missing or out-of-date rates:**
- While a rate is blank, the line that needs it is *missing*, never zero.
- The order is marked **incomplete**, and the report names the variable to set.
- Orders completed before `CM_RATES_EFFECTIVE_FROM` are treated the same way for estimated lines.

**Arithmetic:** integer cents throughout; percentages are parts per million; half-up integer rounding. The calculator
is `backend/src/modules/reporting/contribution-margin.ts`.

**Labels:** a figure that used a rate is labelled *estimated*, with the rate status.

**Confidentiality:** these values are server-only. They never reach apps, API responses, logs or the admin dashboard.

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
| M-1a (inputs) | Values for the `CM_*` variables per environment, from Safaricom charges and SMS invoices or tariffs | Owner |
| B-7 | Rider pay rules — C1 stays pending until then | Owner |
| — | Which taxes Mtaani collects on behalf of the government, and on which lines | Accountant |
