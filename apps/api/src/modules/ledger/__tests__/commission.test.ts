import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { allocationCommission, recalculateAfterReduction } from '../commission';

describe('commission: flat 8%, half up, per shop (D-2, D-3)', () => {
  it('reproduces the MT-48213 money record on A08', () => {
    const shops = [180, 820, 750, 1150].map((s) => allocationCommission(s, 800));
    expect(shops.map((s) => s.commission)).toEqual([14, 66, 60, 92]);
    expect(shops.reduce((a, s) => a + s.commission, 0)).toBe(232);
    expect(shops.reduce((a, s) => a + s.owedToShop, 0)).toBe(2668);
  });

  it('property: commission + owed = subtotal, and commission is within half a shilling of exact', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 50_000_000 }), fc.integer({ min: 0, max: 10_000 }), (sub, bp) => {
        const c = allocationCommission(sub, bp);
        expect(c.commission + c.owedToShop).toBe(sub);
        expect(Math.abs(c.commission - (sub * bp) / 10_000)).toBeLessThanOrEqual(0.5);
      }),
    );
  });

  it('recalculates per shop after a refund (S15 sample)', () => {
    const r = recalculateAfterReduction(180, 120, 800);
    expect(r.before.commission).toBe(14);
    expect(r.after.commission).toBe(5);
    expect(r.commissionReversal).toBe(9);
    expect(r.shopPayableReduction).toBe(111);
  });

});
