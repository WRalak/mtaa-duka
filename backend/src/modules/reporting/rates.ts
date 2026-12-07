/**
 * Provider cost rates for contribution margin (M-1a), read from environment variables only.
 *
 * - Nothing is hardcoded: when a variable is not set the rate is `null`, and every calculation that needs it is
 *   reported as incomplete with the variable's name (never treated as zero).
 * - All parsing is exact string → integer arithmetic. Amounts are minor units (cents); percentages are parts per
 *   million (0.55% = 5500 ppm). No floating point touches a money value.
 * - Rates are not credentials, but they are still server-only: they are never sent to apps, API responses or logs.
 */

export class RateConfigError extends Error {}

/** One band of a tiered fee table: applies to amounts up to and including `upToMinor` (`null` = no upper limit). */
export interface FeeBand {
  upToMinor: number | null;
  fee: { kind: 'fixed'; minor: number } | { kind: 'percent'; ppm: number };
}
export type FeeTable = readonly FeeBand[];

export interface OtherProviderFee {
  label: string;
  minorPerOrder: number;
}

export type RateStatus = 'provisional' | 'verified';

export interface CostRates {
  /** Charge Mtaani bears on a customer M-Pesa payment (STK push / C2B), by payment amount. */
  mpesaCollection: FeeTable | null;
  /** Charge Mtaani bears on an M-Pesa B2C transfer (shop and rider payouts, refunds), by transfer amount. */
  mpesaPayout: FeeTable | null;
  /** Cost of one SMS. */
  smsUnitMinor: number | null;
  /** Other per-order provider costs that are declared (e.g. maps lookups). `null` = none declared. */
  otherPerOrder: readonly OtherProviderFee[] | null;
  /** Where the rates came from (tariff, contract or invoice reference). */
  source: string | null;
  /** First date (EAT, YYYY-MM-DD) the rates apply to. */
  effectiveFrom: string | null;
  status: RateStatus;
}

/** Environment variable names, so messages can say exactly what to set. */
export const RATE_VARS = {
  mpesaCollection: 'CM_MPESA_COLLECTION_FEES',
  mpesaPayout: 'CM_MPESA_PAYOUT_FEES',
  smsUnitMinor: 'CM_SMS_UNIT_COST',
  otherPerOrder: 'CM_OTHER_PROVIDER_FEES_PER_ORDER',
  source: 'CM_RATES_SOURCE',
  effectiveFrom: 'CM_RATES_EFFECTIVE_FROM',
  status: 'CM_RATES_STATUS',
} as const;

const KSH = /^(\d{1,9})(?:\.(\d{1,2}))?$/;
const PERCENT = /^(\d{1,3})(?:\.(\d{1,4}))?%$/;

/** "12.5" → 1250. Exact: digits are joined as strings, never multiplied as floats. */
export function parseKshToMinor(text: string, what: string): number {
  const m = KSH.exec(text.trim());
  if (!m) throw new RateConfigError(`${what}: expected a shilling amount like 12 or 12.50`);
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** "0.55%" → 5500 ppm. */
export function parsePercentToPpm(text: string, what: string): number {
  const m = PERCENT.exec(text.trim());
  if (!m) throw new RateConfigError(`${what}: expected a percentage like 0.55%`);
  const ppm = Number(m[1]) * 10_000 + Number((m[2] ?? '').padEnd(4, '0'));
  if (ppm > 1_000_000) throw new RateConfigError(`${what}: a percentage cannot exceed 100%`);
  return ppm;
}

/**
 * Tiered fee table: comma-separated bands `<up to KSh>=<fee>`, ascending, the last one `*` (no upper limit).
 * A fee is a fixed amount in KSh (`7` or `7.50`) or a percentage of the amount (`0.55%`).
 * Example shape (not real rates): `100=0,1000=10.50,*=0.5%`.
 */
export function parseFeeTable(text: string, name: string): FeeTable {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) throw new RateConfigError(`${name}: no bands`);
  const bands: FeeBand[] = parts.map((part, i) => {
    const [limit, fee, extra] = part.split('=').map((s) => s.trim());
    if (!limit || !fee || extra !== undefined) throw new RateConfigError(`${name}: band ${i + 1} must look like <up to KSh>=<fee>`);
    const upToMinor = limit === '*' ? null : parseKshToMinor(limit, `${name} band ${i + 1} limit`);
    const parsedFee = fee.endsWith('%')
      ? ({ kind: 'percent', ppm: parsePercentToPpm(fee, `${name} band ${i + 1} fee`) } as const)
      : ({ kind: 'fixed', minor: parseKshToMinor(fee, `${name} band ${i + 1} fee`) } as const);
    return { upToMinor, fee: parsedFee };
  });
  bands.forEach((b, i) => {
    const last = i === bands.length - 1;
    if (last !== (b.upToMinor === null)) throw new RateConfigError(`${name}: only the last band may be *, and it must be *`);
    const prev = bands[i - 1];
    if (prev && b.upToMinor !== null && prev.upToMinor !== null && b.upToMinor <= prev.upToMinor) {
      throw new RateConfigError(`${name}: band limits must increase`);
    }
  });
  return bands;
}

/** `label=KSh` pairs separated by commas, e.g. `maps=1.20`. */
export function parseOtherFees(text: string, name: string): OtherProviderFee[] {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) throw new RateConfigError(`${name}: no entries`);
  const seen = new Set<string>();
  return parts.map((part, i) => {
    const [label, amount, extra] = part.split('=').map((s) => s.trim());
    if (!label || !/^[a-z][a-z0-9_-]{0,39}$/.test(label) || !amount || extra !== undefined) {
      throw new RateConfigError(`${name}: entry ${i + 1} must look like <label>=<KSh>, label in lower case`);
    }
    if (seen.has(label)) throw new RateConfigError(`${name}: ${label} appears twice`);
    seen.add(label);
    return { label, minorPerOrder: parseKshToMinor(amount, `${name} ${label}`) };
  });
}

/** Half-up integer division for non-negative numerator and positive denominator (BigInt, so no overflow). */
export function divHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) throw new RangeError('denominator must be positive');
  const sign = numerator < 0n ? -1n : 1n;
  const n = numerator * sign;
  return sign * ((n * 2n + denominator) / (denominator * 2n));
}

/** The fee for one transaction of `amountMinor` under a table. */
export function feeFor(table: FeeTable, amountMinor: number): number {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) throw new RangeError('amount must be a non-negative integer');
  const band = table.find((b) => b.upToMinor === null || amountMinor <= b.upToMinor)!;
  if (band.fee.kind === 'fixed') return band.fee.minor;
  return Number(divHalfUp(BigInt(amountMinor) * BigInt(band.fee.ppm), 1_000_000n));
}

type RawRates = Partial<Record<(typeof RATE_VARS)[keyof typeof RATE_VARS], string>>;

/** Reads the CM_* variables. Throws RateConfigError (naming the variable, never echoing its value) when malformed. */
export function parseCostRates(raw: RawRates): CostRates {
  const get = (k: keyof typeof RATE_VARS) => {
    const v = raw[RATE_VARS[k]];
    return v === undefined || v.trim() === '' ? undefined : v.trim();
  };
  const collection = get('mpesaCollection');
  const payout = get('mpesaPayout');
  const sms = get('smsUnitMinor');
  const other = get('otherPerOrder');
  const effectiveFrom = get('effectiveFrom') ?? null;
  const status = get('status') ?? 'provisional';
  if (status !== 'provisional' && status !== 'verified') throw new RateConfigError(`${RATE_VARS.status}: use provisional or verified`);
  if (effectiveFrom !== null && !/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) {
    throw new RateConfigError(`${RATE_VARS.effectiveFrom}: use a date like 2027-01-01`);
  }
  const rates: CostRates = {
    mpesaCollection: collection ? parseFeeTable(collection, RATE_VARS.mpesaCollection) : null,
    mpesaPayout: payout ? parseFeeTable(payout, RATE_VARS.mpesaPayout) : null,
    smsUnitMinor: sms ? parseKshToMinor(sms, RATE_VARS.smsUnitMinor) : null,
    otherPerOrder: other ? parseOtherFees(other, RATE_VARS.otherPerOrder) : null,
    source: get('source') ?? null,
    effectiveFrom,
    status,
  };
  const anyRate = rates.mpesaCollection || rates.mpesaPayout || rates.smsUnitMinor !== null || rates.otherPerOrder;
  if (anyRate && (!rates.source || !rates.effectiveFrom)) {
    throw new RateConfigError(`${RATE_VARS.source} and ${RATE_VARS.effectiveFrom} are required whenever a CM_ rate is set`);
  }
  if (status === 'verified' && !anyRate) throw new RateConfigError(`${RATE_VARS.status}=verified needs the rates to be set`);
  return rates;
}

/** Which required rate variables are not set — for health of the reporting configuration, names only. */
export function missingRateVars(rates: CostRates): string[] {
  const out: string[] = [];
  if (!rates.mpesaCollection) out.push(RATE_VARS.mpesaCollection);
  if (!rates.mpesaPayout) out.push(RATE_VARS.mpesaPayout);
  if (rates.smsUnitMinor === null) out.push(RATE_VARS.smsUnitMinor);
  return out;
}
