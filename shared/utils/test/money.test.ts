import { describe, expect, it } from 'vitest';
import { centsToKsh, formatKsh, kshToCents, MoneyError, roundHalfUpKsh } from '../src';

describe('money (D-3)', () => {
  it('rounds exact halves up', () => {
    expect(roundHalfUpKsh(125, 400)).toBe(5);
    expect(roundHalfUpKsh(1250, 4)).toBe(1);
    expect(roundHalfUpKsh(1249, 4)).toBe(0);
  });
  it('rejects fractional and negative inputs', () => {
    expect(() => roundHalfUpKsh(10.5, 800)).toThrow(MoneyError);
    expect(() => roundHalfUpKsh(-1, 800)).toThrow(MoneyError);
    expect(() => roundHalfUpKsh(100, 10_001)).toThrow(MoneyError);
  });
  it('formats money as on the designs', () => {
    expect(formatKsh(1250)).toBe('KSh 1,250');
    expect(formatKsh(3150)).toBe('KSh 3,150');
    expect(formatKsh(-450)).toBe('− KSh 450');
  });
  it('converts at the database boundary', () => {
    expect(kshToCents(3150)).toBe(315000);
    expect(centsToKsh(315000)).toBe(3150);
    expect(() => centsToKsh(315050)).toThrow(MoneyError);
  });
});
