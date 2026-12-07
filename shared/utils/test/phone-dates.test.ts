import { describe, expect, it } from 'vitest';
import { eatDate, formatDateEat, formatPhone, formatTimeEat, formatWhenEat, maskPhone, normaliseKenyanPhone } from '../src';

describe('Kenyan phone numbers (C03)', () => {
  it.each([
    ['0712 345 678', '+254712345678'],
    ['712345678', '+254712345678'],
    ['+254 712-345-678', '+254712345678'],
    ['254112345678', '+254112345678'],
    ['0112345678', '+254112345678'],
  ])('%s → %s', (input, out) => expect(normaliseKenyanPhone(input)).toBe(out));
  it.each(['0812 34', '0812345678', '+255712345678', '07123456789', ''])('rejects %s', (input) => {
    expect(normaliseKenyanPhone(input)).toBeNull();
  });
  it('masks and formats', () => {
    expect(maskPhone('0712345678')).toBe('+254 7•• ••• 678');
    expect(formatPhone('+254712345678')).toBe('+254 712 345 678');
    expect(maskPhone(null)).toBeNull();
  });
});

describe('dates in EAT', () => {
  it('uses Nairobi time, not UTC', () => {
    const d = new Date('2026-11-30T15:12:00Z'); // 6:12 pm EAT
    expect(formatTimeEat(d)).toBe('6:12 pm');
    expect(eatDate(new Date('2026-11-30T22:30:00Z'))).toBe('2026-12-01'); // already tomorrow in Nairobi
  });
  it('formats relative days', () => {
    const now = new Date('2026-11-30T16:00:00Z');
    expect(formatWhenEat(new Date('2026-11-30T15:12:00Z'), now)).toBe('Today, 6:12 pm');
    expect(formatWhenEat(new Date('2026-11-29T18:02:00Z'), now)).toBe('Yesterday, 9:02 pm');
  });
});

describe('formatDateEat', () => {
  it('uses the Nairobi calendar day', () => {
    expect(formatDateEat(new Date('2027-01-05T22:30:00Z'))).toBe('6 January 2027');
  });
});
