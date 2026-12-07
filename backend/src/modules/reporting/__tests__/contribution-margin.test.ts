import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../../config/env';
import { apportion, byCategory, byServiceArea, type OrderInput, orderContributionMargin, overall } from '../contribution-margin';
import { feeFor, missingRateVars, parseCostRates, parseFeeTable, parseKshToMinor, parsePercentToPpm } from '../rates';

// Test inputs only. These are made-up shapes, not Safaricom or SMS provider rates.
const RATES = parseCostRates({
  CM_MPESA_COLLECTION_FEES: '100=0,1000=10.50,*=0.5%',
  CM_MPESA_PAYOUT_FEES: '*=15',
  CM_SMS_UNIT_COST: '0.80',
  CM_RATES_SOURCE: 'test fixture',
  CM_RATES_EFFECTIVE_FROM: '2027-01-01',
});
const NO_RATES = parseCostRates({});

const order = (o: Partial<OrderInput> = {}): OrderInput => ({
  orderId: 'o1',
  serviceAreaId: 'area-1',
  completedOn: '2027-02-01',
  commissionMinor: 23_200,
  deliveryFeeMinor: 13_000,
  serviceFeeMinor: 3_000,
  taxesCollectedMinor: 0,
  riderPayMinor: 10_000,
  mpesaCollections: [{ amountMinor: 300_000 }],
  mpesaPayouts: [{ amountMinor: 1_000_000, orderShareMinor: 250_000 }],
  smsCount: 3,
  refundsAndCompensationBorneMinor: 0,
  subsidiesAndPromotionsMinor: 0,
  categories: [
    { category: 'groceries', goodsMinor: 100_000, commissionMinor: 8_000, itemRefundsBorneMinor: 0 },
    { category: 'cooking_gas', goodsMinor: 190_000, commissionMinor: 15_200, itemRefundsBorneMinor: 0 },
  ],
  ...o,
});

describe('rate parsing is exact (M-1a)', () => {
  it('parses shillings and percentages without floating point', () => {
    expect(parseKshToMinor('0.1', 'x')).toBe(10);
    expect(parseKshToMinor('12.05', 'x')).toBe(1205);
    expect(parsePercentToPpm('0.55%', 'x')).toBe(5500);
    expect(parsePercentToPpm('0.0001%', 'x')).toBe(1);
    expect(() => parseKshToMinor('1e3', 'x')).toThrow();
    expect(() => parseKshToMinor('-1', 'x')).toThrow();
    expect(() => parsePercentToPpm('101%', 'x')).toThrow();
  });

  it('validates tiered tables', () => {
    expect(feeFor(parseFeeTable('100=0,1000=10.50,*=0.5%', 'T'), 10_000)).toBe(0);
    expect(feeFor(parseFeeTable('100=0,1000=10.50,*=0.5%', 'T'), 10_001)).toBe(1050);
    expect(feeFor(parseFeeTable('100=0,1000=10.50,*=0.5%', 'T'), 300_000)).toBe(1500);
    expect(() => parseFeeTable('100=1,50=2,*=3', 'T')).toThrow(/increase/);
    expect(() => parseFeeTable('100=1', 'T')).toThrow(/\*/);
    expect(() => parseFeeTable('*=1,100=2', 'T')).toThrow(/\*/);
  });

  it('needs a source and an effective date once any rate is set, and never echoes values', () => {
    expect(() => parseCostRates({ CM_SMS_UNIT_COST: '0.80' })).toThrow(/CM_RATES_SOURCE and CM_RATES_EFFECTIVE_FROM/);
    try {
      parseCostRates({ CM_SMS_UNIT_COST: 'secret-ish-value', CM_RATES_SOURCE: 's', CM_RATES_EFFECTIVE_FROM: '2027-01-01' });
    } catch (e) {
      expect(String(e)).toContain('CM_SMS_UNIT_COST');
      expect(String(e)).not.toContain('secret-ish-value');
    }
  });

  it('nothing set means no rates, not zero rates', () => {
    expect(NO_RATES.mpesaCollection).toBeNull();
    expect(NO_RATES.smsUnitMinor).toBeNull();
    expect(missingRateVars(NO_RATES)).toEqual(['CM_MPESA_COLLECTION_FEES', 'CM_MPESA_PAYOUT_FEES', 'CM_SMS_UNIT_COST']);
    expect(missingRateVars(RATES)).toEqual([]);
  });

  it('is loaded and validated by the backend configuration', () => {
    const base = { DATABASE_URL: 'postgres://x@localhost/x', SUPABASE_JWT_SECRET: 'x'.repeat(32) };
    expect(loadEnv(base).costRates.status).toBe('provisional');
    expect(loadEnv({ ...base, CM_SMS_UNIT_COST: '0.80', CM_RATES_SOURCE: 's', CM_RATES_EFFECTIVE_FROM: '2027-01-01' }).costRates.smsUnitMinor).toBe(80);
    expect(() => loadEnv({ ...base, CM_MPESA_PAYOUT_FEES: 'nonsense', CM_RATES_SOURCE: 's', CM_RATES_EFFECTIVE_FROM: '2027-01-01' })).toThrow(/CM_MPESA_PAYOUT_FEES/);
  });
});

describe('contribution margin (M-1, M-1a–M-1e)', () => {
  it('values every line, labels configured rates as estimated, and keeps the arithmetic exact', () => {
    const m = orderContributionMargin(order(), RATES);
    expect(m.complete).toBe(true);
    // Revenue: commission + full delivery fee + service fee (M-1b, M-1c).
    expect(m.revenueMinor).toBe(23_200 + 13_000 + 3_000);
    // Costs: rider 10,000 (once, M-1b) + collection 0.5% of 3,000 = 1,500 + payout 1,500 × 25% = 375 + 3 SMS × 80 = 240.
    expect(m.costsKnownMinor).toBe(10_000 + 1_500 + 375 + 240);
    expect(m.marginMinor).toBe(39_200 - 12_115);
    expect(m.marginBp).toBe(6909); // 27,085 / 39,200 = 69.09%
    expect(m.estimatedMinor).toBe(1_500 + 375 + 240);
    expect(m.lines.find((l) => l.key === 'mpesa_charges')?.basis).toBe('estimated');
  });

  it('prefers actual charges over configured rates', () => {
    const m = orderContributionMargin(order({ mpesaCollections: [{ amountMinor: 300_000, actualChargeMinor: 700 }], mpesaPayouts: [{ amountMinor: 1_000_000, orderShareMinor: 250_000, actualChargeMinor: 2_200 }], smsActualCostMinor: 250 }), NO_RATES);
    expect(m.lines.find((l) => l.key === 'mpesa_charges')).toMatchObject({ basis: 'actual', amountMinor: -(700 + 550) });
    expect(m.lines.find((l) => l.key === 'sms')).toMatchObject({ basis: 'actual', amountMinor: -250 });
    expect(m.complete).toBe(true);
  });

  it('a missing rate makes the order incomplete and names the variable; it is never zero', () => {
    const m = orderContributionMargin(order(), NO_RATES);
    expect(m.complete).toBe(false);
    expect(m.marginMinor).toBeNull();
    expect(m.marginBp).toBeNull();
    expect(m.lines.find((l) => l.key === 'mpesa_charges')).toMatchObject({ amountMinor: null, basis: 'missing' });
    expect(m.issues.map((i) => i.envVar)).toEqual(['CM_MPESA_COLLECTION_FEES', 'CM_SMS_UNIT_COST']);
    expect(m.marginOfKnownLinesMinor).toBe(39_200 - 10_000);
  });

  it('rates do not apply before their effective date', () => {
    const m = orderContributionMargin(order({ completedOn: '2026-12-31' }), RATES);
    expect(m.complete).toBe(false);
    expect(m.issues[0]?.reason).toMatch(/start on 2027-01-01/);
  });

  it('rider pay stays pending B-7 with no figure (M-1e)', () => {
    const m = orderContributionMargin(order({ riderPayMinor: null }), RATES);
    expect(m.complete).toBe(false);
    expect(m.lines.find((l) => l.key === 'rider_pay')).toMatchObject({ amountMinor: null, basis: 'pending' });
    expect(m.issues.find((i) => i.line === 'rider_pay')?.reason).toMatch(/B-7/);
  });

  it('excludes taxes collected for the government from revenue (M-1c)', () => {
    expect(orderContributionMargin(order({ taxesCollectedMinor: 1_000 }), RATES).revenueMinor).toBe(38_200);
  });

  it('category margins: direct and apportioned kept apart and summing exactly to the order margin (M-1d)', () => {
    const m = orderContributionMargin(order({ categories: [
      { category: 'groceries', goodsMinor: 100_000, commissionMinor: 8_000, itemRefundsBorneMinor: 500 },
      { category: 'cooking_gas', goodsMinor: 190_000, commissionMinor: 15_200, itemRefundsBorneMinor: 0 },
    ] }), RATES);
    const [g, gas] = m.categories;
    expect(g?.directMinor).toBe(7_500);
    expect(gas?.directMinor).toBe(15_200);
    expect((g?.marginMinor ?? 0) + (gas?.marginMinor ?? 0)).toBe(m.marginMinor);
    // Shared lines go in proportion to goods value: 100,000 : 190,000.
    expect(Math.abs((g?.apportionedMinor ?? 0) * 190_000 - (gas?.apportionedMinor ?? 0) * 100_000)).toBeLessThanOrEqual(290_000);
  });

  it('per service area and overall summaries count incomplete orders and list what is missing once', () => {
    const rows = [orderContributionMargin(order(), RATES), orderContributionMargin(order({ orderId: 'o2', riderPayMinor: null }), RATES), orderContributionMargin(order({ orderId: 'o3', serviceAreaId: 'area-2' }), RATES)];
    const areas = byServiceArea(rows);
    expect(areas.find((a) => a.key === 'area-1')).toMatchObject({ orders: 2, incompleteOrders: 1, marginMinor: null });
    expect(areas.find((a) => a.key === 'area-2')?.marginMinor).toBe(27_085);
    expect(overall(rows).issues).toEqual([{ line: 'rider_pay', reason: expect.stringMatching(/B-7/), orders: 1 }]);
    expect(byCategory(rows).find((c) => c.category === 'groceries')?.incompleteOrders).toBe(1);
  });

  it('property: apportioned parts always sum to the whole', () => {
    fc.assert(fc.property(fc.integer({ min: -10_000_000, max: 10_000_000 }), fc.array(fc.integer({ min: 0, max: 5_000_000 }), { minLength: 1, maxLength: 8 }), (amount, weights) => {
      expect(apportion(amount, weights).reduce((a, b) => a + b, 0)).toBe(amount);
    }));
  });
});
