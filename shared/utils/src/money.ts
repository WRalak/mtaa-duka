/**
 * Money (decisions D-3). Business amounts are whole Kenyan shillings (integers). The database stores
 * minor units (cents) with a whole-shilling CHECK; convert only at the boundary with kshToCents/centsToKsh.
 * Rounding is half up to the nearest shilling, using one function everywhere.
 */

export class MoneyError extends Error {}

export function assertWholeKsh(n: number, name: string): void {
  if (!Number.isSafeInteger(n)) throw new MoneyError(`${name} must be a whole number of shillings, got ${n}`);
}

/** Basis points: 800 = 8%. */
export function roundHalfUpKsh(amountKsh: number, rateBp: number): number {
  assertWholeKsh(amountKsh, 'amount');
  assertWholeKsh(rateBp, 'rateBp');
  if (amountKsh < 0) throw new MoneyError('amount must not be negative');
  if (rateBp < 0 || rateBp > 10_000) throw new MoneyError('rateBp must be between 0 and 10000');
  // Integer-only: floor((amount * rate + 5000) / 10000) is half-up for non-negative inputs.
  return Math.floor((amountKsh * rateBp + 5_000) / 10_000);
}

/** "KSh 1,250" — the format used on every screen. */
export function formatKsh(amountKsh: number): string {
  assertWholeKsh(amountKsh, 'amount');
  const abs = Math.abs(amountKsh).toLocaleString('en-KE');
  return amountKsh < 0 ? `− KSh ${abs}` : `KSh ${abs}`;
}

/** KSh → database minor units (cents). */
export function kshToCents(amountKsh: number): number {
  assertWholeKsh(amountKsh, 'amount');
  return amountKsh * 100;
}

/** Database minor units → KSh. Refuses fractional shillings (amounts must stay whole, D-3). */
export function centsToKsh(cents: number): number {
  if (!Number.isSafeInteger(cents) || cents % 100 !== 0) throw new MoneyError(`expected whole shillings in cents, got ${cents}`);
  return cents / 100;
}
