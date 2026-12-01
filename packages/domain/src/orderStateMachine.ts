import type { OrderStatus } from '@mtaani/schemas';

export type Actor = 'system' | 'customer' | 'staff';

interface Transition {
  from: OrderStatus;
  to: OrderStatus;
  actors: readonly Actor[];
}

/**
 * Allowed transitions between the nine PRD states. Mirrored in the `order_status_transitions` table
 * (Slice C migration) so the database rejects anything else. Transitions that depend on open decisions
 * (e.g. B-5 "payment window expires → back to approval?") are deliberately absent until decided.
 */
export const transitions: readonly Transition[] = [
  { from: 'waiting_for_shops', to: 'awaiting_customer_approval', actors: ['system', 'customer'] },
  { from: 'waiting_for_shops', to: 'cancelled', actors: ['customer', 'system', 'staff'] },
  { from: 'awaiting_customer_approval', to: 'awaiting_payment', actors: ['customer'] },
  { from: 'awaiting_customer_approval', to: 'cancelled', actors: ['customer', 'system', 'staff'] },
  { from: 'awaiting_payment', to: 'being_prepared', actors: ['system'] },
  { from: 'awaiting_payment', to: 'under_review', actors: ['system'] },
  { from: 'awaiting_payment', to: 'cancelled', actors: ['customer', 'system', 'staff'] },
  { from: 'being_prepared', to: 'being_collected', actors: ['system'] },
  { from: 'being_prepared', to: 'cancelled', actors: ['system', 'staff'] },
  { from: 'being_prepared', to: 'under_review', actors: ['system', 'staff'] },
  { from: 'being_collected', to: 'on_the_way', actors: ['system'] },
  { from: 'being_collected', to: 'cancelled', actors: ['system', 'staff'] },
  { from: 'being_collected', to: 'under_review', actors: ['system', 'staff'] },
  { from: 'on_the_way', to: 'delivered', actors: ['system'] },
  { from: 'on_the_way', to: 'under_review', actors: ['system', 'staff'] },
  { from: 'under_review', to: 'being_prepared', actors: ['staff'] },
  { from: 'under_review', to: 'delivered', actors: ['staff'] },
  { from: 'under_review', to: 'cancelled', actors: ['staff'] },
];

export const terminalStates: readonly OrderStatus[] = ['delivered', 'cancelled'];
export const statesNeedingReason: readonly OrderStatus[] = ['cancelled', 'under_review'];

export class TransitionError extends Error {}

export function canTransition(from: OrderStatus, to: OrderStatus, actor: Actor): boolean {
  return transitions.some((t) => t.from === from && t.to === to && t.actors.includes(actor));
}

export function assertTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: Actor,
  reasonCode?: string | null,
): void {
  if (!canTransition(from, to, actor))
    throw new TransitionError(`${actor} cannot move an order from ${from} to ${to}`);
  if (statesNeedingReason.includes(to) && !reasonCode)
    throw new TransitionError(`moving to ${to} needs a reason code`);
}
