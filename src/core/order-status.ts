import type { OrderStatus } from './types.js';

/**
 * Order lifecycle:
 *   new → accepted → sending → delivered
 *   new | accepted | sending → cancelled   ("reject" = cancel a new order)
 * delivered and cancelled are final.
 */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['accepted', 'cancelled'],
  accepted: ['sending', 'cancelled'],
  sending: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from];
}

export function isFinal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export class InvalidTransitionError extends Error {
  constructor(
    readonly from: OrderStatus,
    readonly to: OrderStatus,
  ) {
    super(`Invalid order status transition: ${from} → ${to}`);
    this.name = 'InvalidTransitionError';
  }
}
