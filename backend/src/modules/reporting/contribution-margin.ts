import { type CostRates, divHalfUp, feeFor, RATE_VARS } from './rates';

/**
 * Contribution margin (docs/product/contribution-margin.md; decisions M-1, M-1a–M-1e).
 *
 *   Platform revenue  = commission + full delivery fee + customer service fee, each net of taxes collected for
 *                       the government (M-1b, M-1c)
 *   Variable costs    = rider pay + M-Pesa charges + SMS + refunds and compensation borne by Mtaani
 *                       + subsidies and promotions + declared other provider fees
 *   Margin            = revenue − variable costs. Fixed overheads never enter.
 *
 * Integer minor units (cents) throughout; products and divisions go through BigInt with half-up rounding.
 * A line that cannot be valued is never zero: it is `missing` or `pending`, the order is `complete: false`,
 * and `issues` says which input or environment variable is needed.
 */

export type Basis = 'actual' | 'estimated' | 'missing' | 'pending';

export interface MpesaCollection {
  amountMinor: number;
  /** Charge recorded on the transaction, when the record has one. Preferred over the configured rate. */
  actualChargeMinor?: number | null;
}

export interface MpesaPayout {
  /** The whole B2C transfer (a payout batch or a refund). */
  amountMinor: number;
  /** How much of that transfer belongs to this order: the charge is shared in proportion. */
  orderShareMinor: number;
  actualChargeMinor?: number | null;
}

export interface CategoryInput {
  category: string;
  /** Goods value for this category on the order: the allocation key for shared lines (M-1d). */
  goodsMinor: number;
  /** Commission on this category's goods (direct). */
  commissionMinor: number;
  /** Item refunds for this category borne by Mtaani (direct). */
  itemRefundsBorneMinor: number;
}

export interface OrderInput {
  orderId: string;
  serviceAreaId: string | null;
  /** Completion (or failure) date, EAT, YYYY-MM-DD: decides which rates apply. */
  completedOn: string;
  commissionMinor: number;
  deliveryFeeMinor: number;
  serviceFeeMinor: number;
  /** Taxes collected on behalf of the government that are included in the three amounts above (M-1c). */
  taxesCollectedMinor: number;
  /** Rider pay for this order; `null` until the rider pay rules exist (B-7). Never estimated. */
  riderPayMinor: number | null;
  mpesaCollections: MpesaCollection[];
  mpesaPayouts: MpesaPayout[];
  smsCount: number;
  /** Provider invoice amount for this order's SMS, when known. Preferred over the unit cost. */
  smsActualCostMinor?: number | null;
  /** Order-level refunds and compensation borne by Mtaani (not recovered from a shop or rider). */
  refundsAndCompensationBorneMinor: number;
  subsidiesAndPromotionsMinor: number;
  categories: CategoryInput[];
}

export type LineKey =
  | 'commission' | 'delivery_fee' | 'service_fee' | 'taxes_collected'
  | 'rider_pay' | 'mpesa_charges' | 'sms' | 'refunds_compensation' | 'subsidies_promotions' | 'other_provider_fees';

export interface Line {
  key: LineKey;
  kind: 'revenue' | 'cost';
  /** Signed contribution to the margin; `null` when it could not be valued. */
  amountMinor: number | null;
  basis: Basis;
  note?: string;
}

export interface Issue {
  line: LineKey;
  reason: string;
  /** The environment variable to set, when that is what is missing. */
  envVar?: string;
}

export interface CategoryResult {
  category: string;
  directMinor: number;
  /** Shared lines split by goods share (M-1d): labelled apportioned, never "measured". */
  apportionedMinor: number;
  marginMinor: number | null;
}

export interface OrderMargin {
  orderId: string;
  serviceAreaId: string | null;
  lines: Line[];
  revenueMinor: number;
  costsKnownMinor: number;
  /** Revenue − all costs; `null` when any line is missing or pending. */
  marginMinor: number | null;
  /** Revenue − the costs that could be valued. Always shown with `complete: false` beside it. */
  marginOfKnownLinesMinor: number;
  /** Basis points of revenue (1234 = 12.34%); `null` when incomplete or revenue is 0. */
  marginBp: number | null;
  complete: boolean;
  /** Part of the costs that used a configured rate rather than an actual record. */
  estimatedMinor: number;
  rateStatus: CostRates['status'];
  issues: Issue[];
  categories: CategoryResult[];
}

const int = (n: number, what: string) => {
  if (!Number.isSafeInteger(n)) throw new RangeError(`${what} must be an integer number of minor units`);
  return n;
};

export const bpOf = (part: number, whole: number) => (whole === 0 ? null : Number(divHalfUp(BigInt(part) * 10_000n, BigInt(whole))));

/** Splits `amount` across `weights` exactly (largest remainder); the parts always sum to `amount`. */
export function apportion(amount: number, weights: number[]): number[] {
  const total = weights.reduce((a, w) => a + w, 0);
  if (weights.length === 0) return [];
  if (total === 0) return weights.map((_, i) => (i === 0 ? amount : 0));
  const sign = amount < 0 ? -1n : 1n;
  const abs = BigInt(Math.abs(amount));
  const raw = weights.map((w) => abs * BigInt(w));
  const base = raw.map((r) => r / BigInt(total));
  let rest = abs - base.reduce((a, b) => a + b, 0n);
  const order = raw.map((r, i) => ({ i, rem: r % BigInt(total) })).sort((a, b) => (b.rem > a.rem ? 1 : b.rem < a.rem ? -1 : a.i - b.i));
  for (const { i } of order) {
    if (rest === 0n) break;
    base[i] = base[i]! + 1n;
    rest -= 1n;
  }
  return base.map((b) => Number(b * sign));
}

export function orderContributionMargin(o: OrderInput, rates: CostRates): OrderMargin {
  const issues: Issue[] = [];
  const lines: Line[] = [];
  let estimated = 0;
  const ratesApply = rates.effectiveFrom !== null && o.completedOn >= rates.effectiveFrom;
  const rateGap = (envVar: string) =>
    rates.effectiveFrom !== null && o.completedOn < rates.effectiveFrom
      ? `rates in ${RATE_VARS.effectiveFrom} start on ${rates.effectiveFrom}, after this order (${o.completedOn})`
      : `${envVar} is not set`;

  // Revenue (M-1b, M-1c): full fees, net of taxes collected for the government.
  lines.push({ key: 'commission', kind: 'revenue', amountMinor: int(o.commissionMinor, 'commission'), basis: 'actual' });
  lines.push({ key: 'delivery_fee', kind: 'revenue', amountMinor: int(o.deliveryFeeMinor, 'delivery fee'), basis: 'actual' });
  lines.push({ key: 'service_fee', kind: 'revenue', amountMinor: int(o.serviceFeeMinor, 'service fee'), basis: 'actual' });
  lines.push({ key: 'taxes_collected', kind: 'revenue', amountMinor: -int(o.taxesCollectedMinor, 'taxes'), basis: 'actual', note: 'collected for the government; not revenue' });

  // Rider pay (M-1e): actual only.
  if (o.riderPayMinor === null) {
    lines.push({ key: 'rider_pay', kind: 'cost', amountMinor: null, basis: 'pending', note: 'pending B-7' });
    issues.push({ line: 'rider_pay', reason: 'rider pay rules are not decided (B-7); no figure is assumed' });
  } else lines.push({ key: 'rider_pay', kind: 'cost', amountMinor: -int(o.riderPayMinor, 'rider pay'), basis: 'actual' });

  // M-Pesa: actual charges first; otherwise the configured table, labelled estimated.
  {
    let total = 0;
    let est = 0;
    let missing: string | null = null;
    for (const c of o.mpesaCollections) {
      if (c.actualChargeMinor != null) total += int(c.actualChargeMinor, 'charge');
      else if (rates.mpesaCollection && ratesApply) { const f = feeFor(rates.mpesaCollection, c.amountMinor); total += f; est += f; }
      else missing ??= RATE_VARS.mpesaCollection;
    }
    for (const p of o.mpesaPayouts) {
      if (p.orderShareMinor < 0 || p.orderShareMinor > p.amountMinor) throw new RangeError('orderShareMinor must be within the transfer');
      let charge: number | null = null;
      let isEst = false;
      if (p.actualChargeMinor != null) charge = int(p.actualChargeMinor, 'charge');
      else if (rates.mpesaPayout && ratesApply) { charge = feeFor(rates.mpesaPayout, p.amountMinor); isEst = true; }
      else missing ??= RATE_VARS.mpesaPayout;
      if (charge !== null) {
        const share = p.amountMinor === 0 ? 0 : Number(divHalfUp(BigInt(charge) * BigInt(p.orderShareMinor), BigInt(p.amountMinor)));
        total += share;
        if (isEst) est += share;
      }
    }
    if (missing) {
      lines.push({ key: 'mpesa_charges', kind: 'cost', amountMinor: null, basis: 'missing' });
      issues.push({ line: 'mpesa_charges', reason: rateGap(missing), envVar: missing });
    } else {
      lines.push({ key: 'mpesa_charges', kind: 'cost', amountMinor: -total, basis: est > 0 ? 'estimated' : 'actual' });
      estimated += est;
    }
  }

  // SMS: invoice amount first; otherwise count × unit cost, labelled estimated.
  if (o.smsActualCostMinor != null) lines.push({ key: 'sms', kind: 'cost', amountMinor: -int(o.smsActualCostMinor, 'sms cost'), basis: 'actual' });
  else if (o.smsCount === 0) lines.push({ key: 'sms', kind: 'cost', amountMinor: 0, basis: 'actual', note: 'no SMS sent' });
  else if (rates.smsUnitMinor !== null && ratesApply) {
    const cost = int(o.smsCount, 'sms count') * rates.smsUnitMinor;
    lines.push({ key: 'sms', kind: 'cost', amountMinor: -cost, basis: 'estimated' });
    estimated += cost;
  } else {
    lines.push({ key: 'sms', kind: 'cost', amountMinor: null, basis: 'missing' });
    issues.push({ line: 'sms', reason: rateGap(RATE_VARS.smsUnitMinor), envVar: RATE_VARS.smsUnitMinor });
  }

  lines.push({ key: 'refunds_compensation', kind: 'cost', amountMinor: -int(o.refundsAndCompensationBorneMinor + o.categories.reduce((a, c) => a + c.itemRefundsBorneMinor, 0), 'refunds'), basis: 'actual' });
  lines.push({ key: 'subsidies_promotions', kind: 'cost', amountMinor: -int(o.subsidiesAndPromotionsMinor, 'subsidies'), basis: 'actual' });

  // Other declared provider fees: optional. None declared is stated, not assumed.
  if (rates.otherPerOrder && ratesApply) {
    const cost = rates.otherPerOrder.reduce((a, f) => a + f.minorPerOrder, 0);
    lines.push({ key: 'other_provider_fees', kind: 'cost', amountMinor: -cost, basis: 'estimated', note: rates.otherPerOrder.map((f) => f.label).join(', ') });
    estimated += cost;
  } else {
    lines.push({ key: 'other_provider_fees', kind: 'cost', amountMinor: 0, basis: 'actual', note: `none declared in ${RATE_VARS.otherPerOrder}` });
  }

  const revenue = lines.filter((l) => l.kind === 'revenue').reduce((a, l) => a + (l.amountMinor ?? 0), 0);
  const costsKnown = -lines.filter((l) => l.kind === 'cost').reduce((a, l) => a + (l.amountMinor ?? 0), 0);
  const complete = issues.length === 0;
  const known = revenue - costsKnown;

  // Categories (M-1d): commission and item refunds are direct; everything else is apportioned by goods value.
  const direct = new Set<LineKey>(['commission']);
  const sharedSigned = lines.filter((l) => !direct.has(l.key) && l.key !== 'refunds_compensation').reduce((a, l) => a + (l.amountMinor ?? 0), 0)
    - o.refundsAndCompensationBorneMinor;
  const weights = o.categories.map((c) => int(c.goodsMinor, 'goods'));
  const shares = apportion(sharedSigned, weights);
  const categories = o.categories.map((c, i) => {
    const directMinor = c.commissionMinor - c.itemRefundsBorneMinor;
    const apportionedMinor = shares[i] ?? 0;
    return { category: c.category, directMinor, apportionedMinor, marginMinor: complete ? directMinor + apportionedMinor : null };
  });

  return {
    orderId: o.orderId,
    serviceAreaId: o.serviceAreaId,
    lines,
    revenueMinor: revenue,
    costsKnownMinor: costsKnown,
    marginMinor: complete ? known : null,
    marginOfKnownLinesMinor: known,
    marginBp: complete ? bpOf(known, revenue) : null,
    complete,
    estimatedMinor: estimated,
    rateStatus: rates.status,
    issues,
    categories,
  };
}

export interface Summary {
  key: string;
  orders: number;
  incompleteOrders: number;
  revenueMinor: number;
  costsKnownMinor: number;
  marginMinor: number | null;
  marginOfKnownLinesMinor: number;
  marginBp: number | null;
  estimatedMinor: number;
  /** Each missing input once, with how many orders it affects. */
  issues: { line: LineKey; reason: string; envVar?: string; orders: number }[];
}

function summarise(key: string, rows: OrderMargin[]): Summary {
  const revenue = rows.reduce((a, r) => a + r.revenueMinor, 0);
  const costs = rows.reduce((a, r) => a + r.costsKnownMinor, 0);
  const incomplete = rows.filter((r) => !r.complete).length;
  const issues = new Map<string, Summary['issues'][number]>();
  for (const r of rows) for (const i of r.issues) {
    const k = `${i.line}|${i.reason}`;
    const e = issues.get(k) ?? { ...i, orders: 0 };
    e.orders += 1;
    issues.set(k, e);
  }
  const known = revenue - costs;
  return {
    key, orders: rows.length, incompleteOrders: incomplete, revenueMinor: revenue, costsKnownMinor: costs,
    marginMinor: incomplete === 0 ? known : null, marginOfKnownLinesMinor: known,
    marginBp: incomplete === 0 ? bpOf(known, revenue) : null,
    estimatedMinor: rows.reduce((a, r) => a + r.estimatedMinor, 0), issues: [...issues.values()],
  };
}

/** Totals per service area (orders with no area are grouped under "unassigned"). */
export function byServiceArea(rows: OrderMargin[]): Summary[] {
  const groups = new Map<string, OrderMargin[]>();
  for (const r of rows) {
    const k = r.serviceAreaId ?? 'unassigned';
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups].map(([k, g]) => summarise(k, g));
}

export function overall(rows: OrderMargin[]): Summary {
  return summarise('all', rows);
}

export interface CategorySummary {
  category: string;
  directMinor: number;
  apportionedMinor: number;
  marginMinor: number | null;
  incompleteOrders: number;
}

/** Totals per category: direct and apportioned amounts are kept apart (M-1d). */
export function byCategory(rows: OrderMargin[]): CategorySummary[] {
  const m = new Map<string, CategorySummary>();
  for (const r of rows) for (const c of r.categories) {
    const e = m.get(c.category) ?? { category: c.category, directMinor: 0, apportionedMinor: 0, marginMinor: 0, incompleteOrders: 0 };
    e.directMinor += c.directMinor;
    e.apportionedMinor += c.apportionedMinor;
    if (!r.complete) e.incompleteOrders += 1;
    m.set(c.category, e);
  }
  return [...m.values()].map((e) => ({ ...e, marginMinor: e.incompleteOrders === 0 ? e.directMinor + e.apportionedMinor : null }));
}
