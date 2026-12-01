import { ORDER_STATUSES } from '@mtaani/types';
import { describe, expect, it } from 'vitest';
import { assertTransition, canTransition, terminalStates, TransitionError, transitions } from '../order-state-machine';

const all = ORDER_STATUSES;
const actors = ['system', 'customer', 'staff'] as const;

describe('order state machine', () => {
  it('only allows listed transitions (every pair × actor checked)', () => {
    for (const from of all)
      for (const to of all)
        for (const a of actors) {
          const listed = transitions.some((t) => t.from === from && t.to === to && t.actors.includes(a));
          expect(canTransition(from, to, a)).toBe(listed);
        }
  });

  it('terminal states have no exits', () => {
    for (const s of terminalStates) expect(transitions.some((t) => t.from === s)).toBe(false);
  });

  it('customers cannot mark an order paid or delivered', () => {
    expect(canTransition('awaiting_payment', 'being_prepared', 'customer')).toBe(false);
    expect(canTransition('on_the_way', 'delivered', 'customer')).toBe(false);
  });

  it('cancelled and under_review need a reason code', () => {
    expect(() => assertTransition('waiting_for_shops', 'cancelled', 'customer')).toThrow(TransitionError);
    expect(() =>
      assertTransition('waiting_for_shops', 'cancelled', 'customer', 'customer_cancelled'),
    ).not.toThrow();
    expect(() => assertTransition('awaiting_payment', 'under_review', 'system')).toThrow(TransitionError);
  });

  it('every non-terminal state can reach delivered or cancelled', () => {
    const reach = (s: string, seen = new Set<string>()): boolean => {
      if (s === 'delivered' || s === 'cancelled') return true;
      seen.add(s);
      return transitions.filter((t) => t.from === s && !seen.has(t.to)).some((t) => reach(t.to, seen));
    };
    for (const s of all) expect(reach(s)).toBe(true);
  });
});
