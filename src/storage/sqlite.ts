import { DatabaseSync } from 'node:sqlite';
import type { NewOrder, Repository } from '../core/repository.js';
import type {
  CartLine,
  Category,
  Customer,
  NewProduct,
  Order,
  OrderItem,
  OrderStatus,
  Product,
} from '../core/types.js';
import { isLang } from '../core/types.js';

const FIRST_ORDER_NUMBER = 1001;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  TEXT NOT NULL UNIQUE,
  sort  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price       INTEGER NOT NULL CHECK (price >= 0),
  photo       TEXT NOT NULL DEFAULT '',
  available   INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE TABLE IF NOT EXISTS customers (
  id          TEXT PRIMARY KEY,
  channel     TEXT NOT NULL,
  external_id TEXT NOT NULL,
  lang        TEXT NOT NULL,
  name        TEXT NOT NULL DEFAULT '',
  phone       TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS cart_items (
  customer_id TEXT NOT NULL,
  product_id  INTEGER NOT NULL,
  quantity    INTEGER NOT NULL,
  PRIMARY KEY (customer_id, product_id)
);
CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  number       INTEGER NOT NULL UNIQUE,
  customer_id  TEXT NOT NULL,
  items        TEXT NOT NULL,
  subtotal     INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  name         TEXT NOT NULL,
  phone        TEXT NOT NULL,
  fulfillment  TEXT NOT NULL,
  address      TEXT NOT NULL DEFAULT '',
  note         TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE TABLE IF NOT EXISTS user_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

interface ProductRow {
  id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  photo: string;
  available: number;
}

interface OrderRow {
  id: number;
  number: number;
  customer_id: string;
  items: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  name: string;
  phone: string;
  fulfillment: string;
  address: string;
  note: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface CustomerRow {
  id: string;
  channel: string;
  external_id: string;
  lang: string;
  name: string;
  phone: string;
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  categoryId: r.category_id,
  name: r.name,
  description: r.description,
  price: r.price,
  photo: r.photo,
  available: r.available === 1,
});

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  number: r.number,
  customerId: r.customer_id,
  items: JSON.parse(r.items) as OrderItem[],
  subtotal: r.subtotal,
  deliveryFee: r.delivery_fee,
  total: r.total,
  name: r.name,
  phone: r.phone,
  fulfillment: r.fulfillment === 'delivery' ? 'delivery' : 'pickup',
  address: r.address,
  note: r.note,
  status: r.status as OrderStatus,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toCustomer = (r: CustomerRow): Customer => ({
  id: r.id,
  channel: r.channel === 'whatsapp' ? 'whatsapp' : 'telegram',
  externalId: r.external_id,
  lang: isLang(r.lang) ? r.lang : 'fa',
  name: r.name,
  phone: r.phone,
});

/**
 * SQLite repository on Node's built-in `node:sqlite` (no native build step needed).
 * better-sqlite3 was the first choice but needs a C++ toolchain on platforms without
 * prebuilt binaries, so the built-in module is used instead. Use ":memory:" for tests.
 */
export class SqliteRepository implements Repository {
  private readonly db: DatabaseSync;

  constructor(file: string) {
    this.db = new DatabaseSync(file);
    if (file !== ':memory:') this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('PRAGMA foreign_keys = ON');
    this.db.exec(SCHEMA);
  }

  /** Run `fn` inside a transaction. */
  private tx<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  // Categories
  listCategories(): Category[] {
    return this.db
      .prepare('SELECT id, name, sort FROM categories ORDER BY sort, id')
      .all() as unknown as Category[];
  }

  getCategory(id: number): Category | undefined {
    return this.db.prepare('SELECT id, name, sort FROM categories WHERE id = ?').get(id) as
      Category | undefined;
  }

  findCategoryByName(name: string): Category | undefined {
    return this.db.prepare('SELECT id, name, sort FROM categories WHERE name = ?').get(name.trim()) as
      Category | undefined;
  }

  createCategory(name: string): Category {
    const sort = (
      this.db.prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM categories').get() as { s: number }
    ).s;
    const info = this.db.prepare('INSERT INTO categories (name, sort) VALUES (?, ?)').run(name.trim(), sort);
    return { id: Number(info.lastInsertRowid), name: name.trim(), sort };
  }

  // Products
  listProducts(categoryId?: number): Product[] {
    const rows = (categoryId === undefined ?
      this.db.prepare('SELECT * FROM products ORDER BY category_id, name').all()
    : this.db
        .prepare('SELECT * FROM products WHERE category_id = ? ORDER BY name')
        .all(categoryId)) as unknown as ProductRow[];
    return rows.map(toProduct);
  }

  getProduct(id: number): Product | undefined {
    const row = this.db.prepare('SELECT * FROM products WHERE id = ?').get(id) as ProductRow | undefined;
    return row ? toProduct(row) : undefined;
  }

  findProduct(categoryId: number, name: string): Product | undefined {
    const row = this.db
      .prepare('SELECT * FROM products WHERE category_id = ? AND name = ?')
      .get(categoryId, name.trim()) as ProductRow | undefined;
    return row ? toProduct(row) : undefined;
  }

  createProduct(input: NewProduct): Product {
    const info = this.db
      .prepare(
        'INSERT INTO products (category_id, name, description, price, photo, available) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        input.categoryId,
        input.name.trim(),
        input.description ?? '',
        input.price,
        input.photo ?? '',
        input.available === false ? 0 : 1,
      );
    const created = this.getProduct(Number(info.lastInsertRowid));
    if (!created) throw new Error('failed to create product');
    return created;
  }

  updateProduct(id: number, patch: Partial<Omit<Product, 'id'>>): Product | undefined {
    const current = this.getProduct(id);
    if (!current) return undefined;
    const next = { ...current, ...patch };
    this.db
      .prepare(
        'UPDATE products SET category_id = ?, name = ?, description = ?, price = ?, photo = ?, available = ? WHERE id = ?',
      )
      .run(next.categoryId, next.name, next.description, next.price, next.photo, next.available ? 1 : 0, id);
    return this.getProduct(id);
  }

  deleteProduct(id: number): boolean {
    return this.tx(() => {
      this.db.prepare('DELETE FROM cart_items WHERE product_id = ?').run(id);
      return Number(this.db.prepare('DELETE FROM products WHERE id = ?').run(id).changes) > 0;
    });
  }

  countProducts(): number {
    return (this.db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number }).n;
  }

  // Customers
  getCustomer(id: string): Customer | undefined {
    const row = this.db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as CustomerRow | undefined;
    return row ? toCustomer(row) : undefined;
  }

  upsertCustomer(c: Customer): Customer {
    this.db
      .prepare(
        `INSERT INTO customers (id, channel, external_id, lang, name, phone) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET lang = excluded.lang, name = excluded.name, phone = excluded.phone`,
      )
      .run(c.id, c.channel, c.externalId, c.lang, c.name, c.phone);
    return c;
  }

  // Cart
  getCart(customerId: string): CartLine[] {
    return this.db
      .prepare(
        'SELECT product_id AS productId, quantity FROM cart_items WHERE customer_id = ? ORDER BY rowid',
      )
      .all(customerId) as unknown as CartLine[];
  }

  setCartQuantity(customerId: string, productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.db
        .prepare('DELETE FROM cart_items WHERE customer_id = ? AND product_id = ?')
        .run(customerId, productId);
      return;
    }
    this.db
      .prepare(
        `INSERT INTO cart_items (customer_id, product_id, quantity) VALUES (?, ?, ?)
         ON CONFLICT(customer_id, product_id) DO UPDATE SET quantity = excluded.quantity`,
      )
      .run(customerId, productId, quantity);
  }

  clearCart(customerId: string): void {
    this.db.prepare('DELETE FROM cart_items WHERE customer_id = ?').run(customerId);
  }

  // Orders
  createOrder(input: NewOrder): Order {
    const o = input;
    const id = this.tx(() => {
      const max = (this.db.prepare('SELECT MAX(number) AS m FROM orders').get() as { m: number | null }).m;
      const number = max === null ? FIRST_ORDER_NUMBER : max + 1;
      const info = this.db
        .prepare(
          `INSERT INTO orders (number, customer_id, items, subtotal, delivery_fee, total, name, phone,
             fulfillment, address, note, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`,
        )
        .run(
          number,
          o.customerId,
          JSON.stringify(o.items),
          o.subtotal,
          o.deliveryFee,
          o.total,
          o.name,
          o.phone,
          o.fulfillment,
          o.address,
          o.note,
          o.createdAt,
          o.createdAt,
        );
      return Number(info.lastInsertRowid);
    });
    const order = this.getOrder(id);
    if (!order) throw new Error('failed to create order');
    return order;
  }

  getOrder(id: number): Order | undefined {
    const row = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as OrderRow | undefined;
    return row ? toOrder(row) : undefined;
  }

  updateOrderStatus(id: number, status: OrderStatus, updatedAt: string): Order | undefined {
    this.db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, updatedAt, id);
    return this.getOrder(id);
  }

  listOrdersByCustomer(customerId: string, limit: number): Order[] {
    return (
      this.db
        .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT ?')
        .all(customerId, limit) as unknown as OrderRow[]
    ).map(toOrder);
  }

  listOrdersBetween(fromIso: string, toIso: string): Order[] {
    return (
      this.db
        .prepare('SELECT * FROM orders WHERE created_at >= ? AND created_at < ? ORDER BY id')
        .all(fromIso, toIso) as unknown as OrderRow[]
    ).map(toOrder);
  }

  // State
  getState(key: string): unknown {
    const row = this.db.prepare('SELECT value FROM user_state WHERE key = ?').get(key) as
      { value: string } | undefined;
    return row ? (JSON.parse(row.value) as unknown) : undefined;
  }

  setState(key: string, value: unknown): void {
    if (value === undefined || value === null) {
      this.db.prepare('DELETE FROM user_state WHERE key = ?').run(key);
      return;
    }
    this.db
      .prepare(
        'INSERT INTO user_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      )
      .run(key, JSON.stringify(value));
  }

  close(): void {
    this.db.close();
  }
}
