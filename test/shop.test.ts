import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InvalidTransitionError } from '../src/core/order-status.js';
import { ShopService } from '../src/core/shop.js';
import { SqliteRepository } from '../src/storage/sqlite.js';

let repo: SqliteRepository;
let shop: ShopService;
let now = new Date('2026-12-18T06:00:00Z'); // 10:30 Kabul

beforeEach(() => {
  repo = new SqliteRepository(':memory:');
  shop = new ShopService(repo, { deliveryFee: 50, now: () => now });
});
afterEach(() => repo.close());

const draft = {
  name: 'احمد',
  phone: '+93799123456',
  fulfillment: 'delivery' as const,
  address: 'کارته ۴',
  note: '',
};

describe('ShopService', () => {
  it('imports a catalog idempotently (upsert by category + name)', () => {
    const rows = [
      { category: 'چای', name: 'چای سبز', price: 260, description: '', photo: '', available: true },
      { category: 'چای', name: 'بوره', price: 75, description: '', photo: '', available: true },
    ];
    expect(shop.importCatalog(rows)).toEqual({ created: 2, updated: 0, categories: 1 });
    expect(shop.importCatalog([{ ...rows[0]!, price: 280 }])).toEqual({
      created: 0,
      updated: 1,
      categories: 0,
    });
    expect(repo.countProducts()).toBe(2);
    expect(shop.listProducts().find((p) => p.name === 'چای سبز')?.price).toBe(280);
  });

  it('places an order with snapshot prices, delivery fee and a short number, then clears the cart', () => {
    const tea = shop.addProduct({ categoryName: 'چای', name: 'چای سبز', price: 260 });
    const customer = shop.ensureCustomer('telegram', 111, 'fa');
    shop.changeCart(customer.id, tea.id, 1);
    shop.changeCart(customer.id, tea.id, 1);
    const result = shop.placeOrder(customer, draft);
    if (!result.ok) throw new Error(result.reason);
    expect(result.order).toMatchObject({
      number: 1001,
      subtotal: 520,
      deliveryFee: 50,
      total: 570,
      status: 'new',
    });
    expect(shop.cartTotals(customer.id).lines).toEqual([]);

    shop.updatePrice(tea.id, 999);
    expect(shop.getOrder(result.order.id)?.items[0]?.unitPrice).toBe(260);

    shop.changeCart(customer.id, tea.id, 1);
    const second = shop.placeOrder(customer, { ...draft, fulfillment: 'pickup' });
    expect(second.ok && second.order.number).toBe(1002);
    expect(second.ok && second.order.deliveryFee).toBe(0);
  });

  it('refuses an empty cart and out-of-stock additions', () => {
    const p = shop.addProduct({ categoryName: 'سبزی', name: 'کچالو', price: 40 });
    const customer = shop.ensureCustomer('telegram', 222, 'ps');
    expect(shop.placeOrder(customer, draft)).toEqual({ ok: false, reason: 'emptyCart' });
    shop.toggleAvailability(p.id);
    expect(shop.changeCart(customer.id, p.id, 1)).toEqual({ ok: false, reason: 'outOfStock' });
  });

  it('enforces status transitions and builds the daily report in Kabul time', () => {
    const p = shop.addProduct({ categoryName: 'لبنیات', name: 'شیر', price: 60 });
    const customer = shop.ensureCustomer('telegram', 333, 'fa');
    const place = () => {
      shop.changeCart(customer.id, p.id, 2);
      const r = shop.placeOrder(customer, { ...draft, fulfillment: 'pickup' });
      if (!r.ok) throw new Error(r.reason);
      return r.order;
    };
    const a = place();
    const b = place();
    expect(() => shop.setOrderStatus(a.id, 'delivered')).toThrow(InvalidTransitionError);
    shop.setOrderStatus(a.id, 'accepted');
    shop.setOrderStatus(a.id, 'sending');
    expect(shop.setOrderStatus(a.id, 'delivered')?.status).toBe('delivered');
    shop.setOrderStatus(b.id, 'cancelled');

    const report = shop.dailyReport();
    expect(report).toMatchObject({ count: 2, cancelled: 1, delivered: 1, sales: 120, average: 120 });
    expect(report.top).toEqual([{ name: 'شیر', quantity: 2 }]);

    now = new Date('2026-12-19T20:00:00Z'); // next Kabul day
    expect(shop.todaysOrders()).toEqual([]);
    now = new Date('2026-12-18T06:00:00Z');
  });
});
