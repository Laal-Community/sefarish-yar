import { describe, expect, it } from 'vitest';
import { changeQuantity, clampQuantity, MAX_QUANTITY_PER_LINE, priceCart } from '../src/core/cart.js';
import type { Product } from '../src/core/types.js';

const product = (id: number, price: number, available = true): Product => ({
  id,
  categoryId: 1,
  name: `p${id}`,
  description: '',
  price,
  photo: '',
  available,
});
const catalog = new Map([
  [1, product(1, 850)],
  [2, product(2, 75)],
  [3, product(3, 40, false)],
]);
const lookup = (id: number) => catalog.get(id);

describe('cart quantities', () => {
  it('adds, increments, decrements and removes lines', () => {
    let lines = changeQuantity([], 1, 1);
    expect(lines).toEqual([{ productId: 1, quantity: 1 }]);
    lines = changeQuantity(lines, 1, 1);
    expect(lines).toEqual([{ productId: 1, quantity: 2 }]);
    lines = changeQuantity(lines, 2, 3);
    lines = changeQuantity(lines, 1, -2);
    expect(lines).toEqual([{ productId: 2, quantity: 3 }]);
  });

  it('never goes below zero or above the per-line maximum', () => {
    expect(changeQuantity([], 1, -1)).toEqual([]);
    expect(clampQuantity(1000)).toBe(MAX_QUANTITY_PER_LINE);
    expect(clampQuantity(Number.NaN)).toBe(0);
    expect(clampQuantity(2.7)).toBe(2);
  });
});

describe('priceCart', () => {
  it('sums line totals', () => {
    const totals = priceCart(
      [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 3 },
      ],
      lookup,
    );
    expect(totals.subtotal).toBe(850 * 2 + 75 * 3);
    expect(totals.itemCount).toBe(5);
    expect(totals.deliveryFee).toBe(0);
    expect(totals.total).toBe(1925);
  });

  it('drops missing and out-of-stock products', () => {
    const totals = priceCart(
      [
        { productId: 1, quantity: 1 },
        { productId: 3, quantity: 4 },
        { productId: 99, quantity: 1 },
      ],
      lookup,
    );
    expect(totals.lines.map((l) => l.product.id)).toEqual([1]);
    expect(totals.dropped.map((l) => l.productId)).toEqual([3, 99]);
    expect(totals.total).toBe(850);
  });

  it('adds the delivery fee only for non-empty delivery orders', () => {
    const lines = [{ productId: 2, quantity: 2 }];
    expect(priceCart(lines, lookup, { fulfillment: 'delivery', deliveryFee: 50 }).total).toBe(200);
    expect(priceCart(lines, lookup, { fulfillment: 'pickup', deliveryFee: 50 }).total).toBe(150);
    expect(priceCart([], lookup, { fulfillment: 'delivery', deliveryFee: 50 }).total).toBe(0);
  });
});
