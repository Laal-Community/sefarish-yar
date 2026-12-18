import type { CartLine, Fulfillment, Product } from './types.js';

export const MAX_QUANTITY_PER_LINE = 99;

export interface PricedLine {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface CartTotals {
  lines: PricedLine[];
  /** Lines whose product was deleted or is out of stock; they are not counted. */
  dropped: CartLine[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
}

/** Clamp a requested quantity to [0, MAX_QUANTITY_PER_LINE]. */
export function clampQuantity(q: number): number {
  if (!Number.isFinite(q)) return 0;
  return Math.max(0, Math.min(MAX_QUANTITY_PER_LINE, Math.trunc(q)));
}

/** Add `delta` (may be negative) to the quantity of `productId`; returns new lines (immutable). */
export function changeQuantity(lines: CartLine[], productId: number, delta: number): CartLine[] {
  const current = lines.find((l) => l.productId === productId)?.quantity ?? 0;
  const next = clampQuantity(current + delta);
  const rest = lines.filter((l) => l.productId !== productId);
  return next > 0 ? [...rest, { productId, quantity: next }] : rest;
}

/**
 * Price a cart against the current catalog.
 * Delivery fee only applies to delivery orders with at least one item.
 */
export function priceCart(
  lines: CartLine[],
  lookup: (productId: number) => Product | undefined,
  opts: { fulfillment?: Fulfillment; deliveryFee?: number } = {},
): CartTotals {
  const priced: PricedLine[] = [];
  const dropped: CartLine[] = [];
  for (const line of lines) {
    const product = lookup(line.productId);
    const quantity = clampQuantity(line.quantity);
    if (!product || !product.available || quantity === 0) {
      dropped.push(line);
      continue;
    }
    priced.push({ product, quantity, lineTotal: product.price * quantity });
  }
  const subtotal = priced.reduce((sum, l) => sum + l.lineTotal, 0);
  const itemCount = priced.reduce((sum, l) => sum + l.quantity, 0);
  const deliveryFee =
    opts.fulfillment === 'delivery' && itemCount > 0 ? Math.max(0, opts.deliveryFee ?? 0) : 0;
  return { lines: priced, dropped, itemCount, subtotal, deliveryFee, total: subtotal + deliveryFee };
}
