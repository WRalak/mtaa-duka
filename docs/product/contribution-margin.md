# Contribution margin — pilot reporting method

Status: **definition approved by the owner (2026-12-07, register M-1). The cost rates are not supplied yet.**
Reporting is built in Slice I (A14 Analytics & reports). Nothing here is implemented yet.

## 1. Definition (owner's words)

> Contribution Margin = Platform Revenue − Variable Operating Costs.

**Included:** shop commissions, delivery fees retained, rider payments, M-Pesa charges, SMS costs, refunds and
compensation, delivery subsidies and promotions.
**Excluded:** fixed overheads (salaries, office, hosting, software subscriptions, marketing that is not tied to an
order, legal and audit fees).

**Required views:** per order, as a percentage, per category, per service area.
**Requirement:** the calculation must be transparent and configurable.

## 2. Components

Each line is one figure in the report. Every figure carries its source and the rate version it used, so anyone can
trace a figure back to the records behind it.

| # | Line | Sign | Source (actual records first) | Fallback when no actual record exists |
|---|---|---|---|---|
| R1 | Shop commission | + | `shop_allocations.commission_minor` after final settlement (refunds already reflected, D-2) | — (always recorded) |
| R2 | Delivery fees charged to the customer | + | the order's delivery fee as charged | — |
| C1 | Rider payments for the order | − | rider earnings ledger lines for the job | none: shown as **missing** until rider pay rules exist (B-7) |
| C2 | M-Pesa charges | − | Daraja transaction charges recorded on the payment, refund and payout (B2C) records | `cm.mpesa.*` rates (§4), flagged *estimated* |
| C3 | SMS costs | − | count of SMS sent for the order (OTP, status, delivery code) from the notification log | `cm.sms.cost_per_message_minor` × count, flagged *estimated* |
| C4 | Refunds and compensation borne by Mtaani | − | refund and goodwill ledger lines **not** recovered from a shop or rider | — |
| C5 | Delivery subsidies and promotions funded by Mtaani | − | discount and fee-waiver ledger lines funded by the platform | — |

**Delivery fees retained** is shown as a subtotal: `R2 − C1`. See M-1b in §6: if "delivery fees retained" was meant
as the revenue line itself, rider payments must not be subtracted a second time. Until the owner confirms, the report
uses the reading above, which cannot double-count.

```
Platform revenue          = R1 + R2
Variable operating costs  = C1 + C2 + C3 + C4 + C5
Contribution margin (KSh) = Platform revenue − Variable operating costs
Contribution margin (%)   = Contribution margin ÷ Platform revenue × 100   (shown as "—" when revenue is 0)
```

Money is integer shillings (minor units, as everywhere else). Percentages are rounded to one decimal place for display
only; sums are always taken on the unrounded amounts.

## 3. Views

| View | How it is built |
|---|---|
| **Per order** | One row per completed or failed order: every line above, with an *estimated* flag on any line that used a configured rate instead of an actual record. |
| **Per category** | Order-level lines (R2, C1, C2, C3, C5 when not item-specific) are split across the order's categories in proportion to each category's share of the order's goods subtotal (default allocation key, `cm.allocation.key = goods_subtotal`). Commission (R1) and item-level refunds (C4) go to their own category directly. The allocation key is configurable; see M-1d. |
| **Per service area** | Sum of per-order rows by the order's delivery service area (P1 `service_areas`). Also shown per area per week for the pilot report (K-9). |
| **Period totals** | Sum of per-order rows by order completion date (East Africa Time). Refunds and compensation paid later are added back to the original order, and the period report shows a "late adjustments" line so totals never change silently. |

Failed and cancelled orders are included: their costs (SMS, M-Pesa reversal charges, compensation) are real variable
costs, often with no revenue.

## 4. Configuration (no values set)

Rates are platform settings, changed through the existing maker-checker approval with audit, and versioned like
`commission.rate_bp`. **None has a value yet** — finance must supply them (M-1a). While a rate is empty, any line
that needs it is shown as *missing*, never as zero.

| Key | Meaning |
|---|---|
| `cm.mpesa.c2b_charge` | Charge on a customer STK payment, if Mtaani bears one (rate or tiered table) |
| `cm.mpesa.b2c_charge` | Charge per payout or refund sent by B2C (tiered table by amount) |
| `cm.sms.cost_per_message_minor` | Cost of one SMS |
| `cm.allocation.key` | How order-level lines are split across categories (`goods_subtotal` default) |
| `cm.include.service_fee` | Whether the customer service fee (`fees.service`) counts as platform revenue (M-1c) |

Each published value records who proposed it, who approved it, and the date from which it applies. Reports state
which version each figure used.

## 5. Transparency rules

- Every figure on the report can be opened to the per-order rows behind it; every per-order line links to its
  source record.
- Estimated lines are labelled *estimated* and counted separately in the totals ("of which estimated: KSh …").
- Missing inputs are shown as *missing*, never filled with a guess.
- Fixed overheads never enter the calculation, even if a ledger line exists for them.

## 6. Still open

| ID | Question | Owner |
|---|---|---|
| M-1a | The rates in §4: M-Pesa charges actually borne by Mtaani, SMS unit cost | Finance |
| M-1b | "Delivery fees retained": revenue is the full delivery fee with rider pay as a cost (used here), or the retained part only? | Owner |
| M-1c | Is the customer service fee platform revenue for this measure? | Owner |
| M-1d | Category allocation key for order-level costs (default: goods subtotal share) | Owner / finance |
| B-7 | Rider pay rules — needed before C1 can be calculated | Owner |
