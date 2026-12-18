import type { Order } from './types.js';

export interface DailyReport {
  count: number;
  cancelled: number;
  delivered: number;
  /** Sum of totals of all orders that were not cancelled. */
  sales: number;
  /** Average total of non-cancelled orders (0 when none). */
  average: number;
  /** Best sellers by quantity among non-cancelled orders, max 5. */
  top: { name: string; quantity: number }[];
}

export function buildDailyReport(orders: Order[]): DailyReport {
  const active = orders.filter((o) => o.status !== 'cancelled');
  const sales = active.reduce((s, o) => s + o.total, 0);
  const qty = new Map<string, number>();
  for (const o of active) {
    for (const it of o.items) qty.set(it.name, (qty.get(it.name) ?? 0) + it.quantity);
  }
  const top = [...qty.entries()]
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
    .slice(0, 5);
  return {
    count: orders.length,
    cancelled: orders.length - active.length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
    sales,
    average: active.length ? Math.round(sales / active.length) : 0,
    top,
  };
}
