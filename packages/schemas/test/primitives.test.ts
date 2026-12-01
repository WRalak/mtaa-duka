import { describe, expect, it } from 'vitest';
import { KenyanPhone, normaliseKenyanPhone, OrderStatus } from '../src';

describe('Kenyan phone normalisation (C03)', () => {
  it.each([
    ['0712 345 678', '+254712345678'],
    ['712345678', '+254712345678'],
    ['+254 712-345-678', '+254712345678'],
    ['254112345678', '+254112345678'],
    ['0112345678', '+254112345678'],
  ])('%s → %s', (input, out) => expect(normaliseKenyanPhone(input)).toBe(out));

  it.each(['0812 34', '0812345678', '+255712345678', '07123456789', ''])('rejects %s', (input) => {
    expect(normaliseKenyanPhone(input)).toBeNull();
    expect(KenyanPhone.safeParse(input).success).toBe(false);
  });
});

describe('order states', () => {
  it('has exactly the nine PRD states', () => {
    expect(OrderStatus.options).toHaveLength(9);
  });
});
