import { changeQuantity, priceCart, type CartTotals } from './cart.js';
import type { CatalogRow } from './catalog-import.js';
import { isCheckoutComplete, type CheckoutDraft } from './checkout.js';
import { kabulDayRange } from './format.js';
import { canTransition, InvalidTransitionError } from './order-status.js';
import { buildDailyReport, type DailyReport } from './report.js';
import type { Repository } from './repository.js';
import type {
  Category,
  ChannelId,
  Customer,
  Fulfillment,
  Lang,
  Order,
  OrderStatus,
  Product,
} from './types.js';

export interface ShopOptions {
  /** Flat delivery fee in AFN added to delivery orders (0 = free). */
  deliveryFee?: number;
  now?: () => Date;
}

export type CartChange = { ok: true; quantity: number } | { ok: false; reason: 'notFound' | 'outOfStock' };

export type PlaceOrderResult = { ok: true; order: Order } | { ok: false; reason: 'emptyCart' | 'incomplete' };

export interface ImportSummary {
  created: number;
  updated: number;
  categories: number;
}

/** Channel-agnostic application service: catalog, cart, orders and reports. */
export class ShopService {
  readonly deliveryFee: number;
  private readonly now: () => Date;

  constructor(
    readonly repo: Repository,
    opts: ShopOptions = {},
  ) {
    this.deliveryFee = Math.max(0, opts.deliveryFee ?? 0);
    this.now = opts.now ?? (() => new Date());
  }

  // ── Customers ─────────────────────────────────────────────────────────
  static customerId(channel: ChannelId, externalId: string | number): string {
    return `${channel}:${externalId}`;
  }

  getCustomer(channel: ChannelId, externalId: string | number): Customer | undefined {
    return this.repo.getCustomer(ShopService.customerId(channel, externalId));
  }

  ensureCustomer(channel: ChannelId, externalId: string | number, lang: Lang): Customer {
    const existing = this.getCustomer(channel, externalId);
    if (existing) return existing;
    return this.repo.upsertCustomer({
      id: ShopService.customerId(channel, externalId),
      channel,
      externalId: String(externalId),
      lang,
      name: '',
      phone: '',
    });
  }

  setLanguage(customer: Customer, lang: Lang): Customer {
    return this.repo.upsertCustomer({ ...customer, lang });
  }

  // ── Catalog ───────────────────────────────────────────────────────────
  /** Categories that contain at least one product. */
  browseCategories(): Category[] {
    const withProducts = new Set(this.repo.listProducts().map((p) => p.categoryId));
    return this.repo.listCategories().filter((c) => withProducts.has(c.id));
  }

  listProducts(categoryId?: number): Product[] {
    return this.repo.listProducts(categoryId);
  }

  getProduct(id: number): Product | undefined {
    return this.repo.getProduct(id);
  }

  getOrCreateCategory(name: string): Category {
    const clean = name.trim();
    return this.repo.findCategoryByName(clean) ?? this.repo.createCategory(clean);
  }

  addProduct(input: {
    categoryName: string;
    name: string;
    price: number;
    description?: string;
    photo?: string;
  }): Product {
    const category = this.getOrCreateCategory(input.categoryName);
    return this.repo.createProduct({
      categoryId: category.id,
      name: input.name.trim(),
      price: Math.round(input.price),
      description: input.description?.trim() ?? '',
      photo: input.photo ?? '',
      available: true,
    });
  }

  updatePrice(productId: number, price: number): Product | undefined {
    return this.repo.updateProduct(productId, { price: Math.round(price) });
  }

  toggleAvailability(productId: number): Product | undefined {
    const p = this.repo.getProduct(productId);
    if (!p) return undefined;
    return this.repo.updateProduct(productId, { available: !p.available });
  }

  deleteProduct(productId: number): boolean {
    return this.repo.deleteProduct(productId);
  }

  /** Upsert rows by (category, name): existing products get new price/description/photo/availability. */
  importCatalog(rows: CatalogRow[]): ImportSummary {
    const summary: ImportSummary = { created: 0, updated: 0, categories: 0 };
    for (const row of rows) {
      let category = this.repo.findCategoryByName(row.category);
      if (!category) {
        category = this.repo.createCategory(row.category);
        summary.categories++;
      }
      const existing = this.repo.findProduct(category.id, row.name);
      if (existing) {
        this.repo.updateProduct(existing.id, {
          price: row.price,
          description: row.description || existing.description,
          photo: row.photo || existing.photo,
          available: row.available,
        });
        summary.updated++;
      } else {
        this.repo.createProduct({
          categoryId: category.id,
          name: row.name,
          price: row.price,
          description: row.description,
          photo: row.photo,
          available: row.available,
        });
        summary.created++;
      }
    }
    return summary;
  }

  // ── Cart ──────────────────────────────────────────────────────────────
  cartQuantity(customerId: string, productId: number): number {
    return this.repo.getCart(customerId).find((l) => l.productId === productId)?.quantity ?? 0;
  }

  changeCart(customerId: string, productId: number, delta: number): CartChange {
    const product = this.repo.getProduct(productId);
    if (!product) return { ok: false, reason: 'notFound' };
    if (delta > 0 && !product.available) return { ok: false, reason: 'outOfStock' };
    const lines = changeQuantity(this.repo.getCart(customerId), productId, delta);
    const quantity = lines.find((l) => l.productId === productId)?.quantity ?? 0;
    this.repo.setCartQuantity(customerId, productId, quantity);
    return { ok: true, quantity };
  }

  clearCart(customerId: string): void {
    this.repo.clearCart(customerId);
  }

  cartTotals(customerId: string, fulfillment?: Fulfillment): CartTotals {
    return priceCart(this.repo.getCart(customerId), (id) => this.repo.getProduct(id), {
      fulfillment,
      deliveryFee: this.deliveryFee,
    });
  }

  // ── Orders ────────────────────────────────────────────────────────────
  placeOrder(customer: Customer, draft: CheckoutDraft): PlaceOrderResult {
    if (!isCheckoutComplete(draft)) return { ok: false, reason: 'incomplete' };
    const totals = this.cartTotals(customer.id, draft.fulfillment);
    if (totals.lines.length === 0) return { ok: false, reason: 'emptyCart' };
    const order = this.repo.createOrder({
      customerId: customer.id,
      items: totals.lines.map((l) => ({
        productId: l.product.id,
        name: l.product.name,
        unitPrice: l.product.price,
        quantity: l.quantity,
      })),
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      total: totals.total,
      name: draft.name,
      phone: draft.phone,
      fulfillment: draft.fulfillment,
      address: draft.fulfillment === 'delivery' ? (draft.address ?? '') : '',
      note: draft.note ?? '',
      createdAt: this.now().toISOString(),
    });
    this.repo.clearCart(customer.id);
    this.repo.upsertCustomer({ ...customer, name: draft.name, phone: draft.phone });
    return { ok: true, order };
  }

  getOrder(id: number): Order | undefined {
    return this.repo.getOrder(id);
  }

  /** Move an order to a new status; throws InvalidTransitionError if not allowed. */
  setOrderStatus(orderId: number, to: OrderStatus): Order | undefined {
    const order = this.repo.getOrder(orderId);
    if (!order) return undefined;
    if (!canTransition(order.status, to)) throw new InvalidTransitionError(order.status, to);
    return this.repo.updateOrderStatus(orderId, to, this.now().toISOString());
  }

  customerOrders(customerId: string, limit = 10): Order[] {
    return this.repo.listOrdersByCustomer(customerId, limit);
  }

  todaysOrders(): Order[] {
    const { start, end } = kabulDayRange(this.now());
    return this.repo.listOrdersBetween(start.toISOString(), end.toISOString());
  }

  dailyReport(): DailyReport {
    return buildDailyReport(this.todaysOrders());
  }

  currentTime(): Date {
    return this.now();
  }
}
