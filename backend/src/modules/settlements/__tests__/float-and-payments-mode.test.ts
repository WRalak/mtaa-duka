import { describe, expect, it } from 'vitest';
import { effectivePaymentsMode, movesRealMoney, PaymentsModeError } from '../../payments/payments-mode.service';
import { assessFloat } from '../float.service';

describe('B2C float thresholds (D-18)', () => {
  it('A20 sample is critical because the next 48 h are not covered', () => {
    const a = assessFloat({ balanceKsh: 212_400, forecast7dKsh: 1_310_000, approvedNext48hKsh: 399_000 });
    expect(a.level).toBe('critical');
    expect(a.shortfall48hKsh).toBe(186_600);
    expect(Math.round(a.coverPctOf7d!)).toBe(16);
  });
  it('warning below 30%, critical below 15%', () => {
    expect(assessFloat({ balanceKsh: 290, forecast7dKsh: 1000, approvedNext48hKsh: 0 }).level).toBe(
      'warning',
    );
    expect(assessFloat({ balanceKsh: 149, forecast7dKsh: 1000, approvedNext48hKsh: 0 }).level).toBe(
      'critical',
    );
    expect(assessFloat({ balanceKsh: 300, forecast7dKsh: 1000, approvedNext48hKsh: 300 }).level).toBe('ok');
  });
  it('thresholds are configurable', () => {
    expect(
      assessFloat(
        { balanceKsh: 300, forecast7dKsh: 1000, approvedNext48hKsh: 0 },
        { warningPctOf7d: 40, criticalPctOf7d: 20 },
      ).level,
    ).toBe('warning');
  });
});

describe('payments feature flag (D-17)', () => {
  it('production needs both sign-offs', () => {
    expect(() => effectivePaymentsMode({ mode: 'production' })).toThrow(PaymentsModeError);
    expect(() => effectivePaymentsMode({ mode: 'production', legalSignoffRef: 'LEGAL-1' })).toThrow(
      PaymentsModeError,
    );
    expect(
      effectivePaymentsMode({ mode: 'production', legalSignoffRef: 'L', safaricomSignoffRef: 'S' }),
    ).toBe('production');
  });
  it('sandbox never moves real money', () => {
    expect(movesRealMoney(effectivePaymentsMode({ mode: 'sandbox' }))).toBe(false);
  });
});
