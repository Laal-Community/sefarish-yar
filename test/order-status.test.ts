import { describe, expect, it } from 'vitest';
import { canTransition, isFinal, nextStatuses } from '../src/core/order-status.js';
import { ORDER_STATUSES, type OrderStatus } from '../src/core/types.js';

describe('order status transitions', () => {
  it('follows new → accepted → sending → delivered', () => {
    expect(canTransition('new', 'accepted')).toBe(true);
    expect(canTransition('accepted', 'sending')).toBe(true);
    expect(canTransition('sending', 'delivered')).toBe(true);
  });

  it('allows cancelling (rejecting) any open order', () => {
    for (const s of ['new', 'accepted', 'sending'] as OrderStatus[])
      expect(canTransition(s, 'cancelled')).toBe(true);
  });

  it('forbids skipping steps, going back, and leaving final states', () => {
    expect(canTransition('new', 'sending')).toBe(false);
    expect(canTransition('new', 'delivered')).toBe(false);
    expect(canTransition('sending', 'accepted')).toBe(false);
    for (const to of ORDER_STATUSES) {
      expect(canTransition('delivered', to)).toBe(false);
      expect(canTransition('cancelled', to)).toBe(false);
    }
  });

  it('reports final states', () => {
    expect(ORDER_STATUSES.filter(isFinal)).toEqual(['delivered', 'cancelled']);
    expect(nextStatuses('new')).toEqual(['accepted', 'cancelled']);
  });
});
