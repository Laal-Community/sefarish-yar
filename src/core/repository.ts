import type {
  CartLine,
  Category,
  Customer,
  NewProduct,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Fulfillment,
} from './types.js';

export interface NewOrder {
  customerId: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  address: string;
  note: string;
  createdAt: string;
}

/**
 * Storage port. The default implementation is SQLite (src/storage/sqlite.ts);
 * any other store (Postgres, JSON file, ...) only has to implement this interface.
 */
export interface Repository {
  // Categories
  listCategories(): Category[];
  getCategory(id: number): Category | undefined;
  findCategoryByName(name: string): Category | undefined;
  createCategory(name: string): Category;

  // Products
  listProducts(categoryId?: number): Product[];
  getProduct(id: number): Product | undefined;
  findProduct(categoryId: number, name: string): Product | undefined;
  createProduct(input: NewProduct): Product;
  updateProduct(id: number, patch: Partial<Omit<Product, 'id'>>): Product | undefined;
  deleteProduct(id: number): boolean;
  countProducts(): number;

  // Customers
  getCustomer(id: string): Customer | undefined;
  upsertCustomer(customer: Customer): Customer;

  // Cart
  getCart(customerId: string): CartLine[];
  setCartQuantity(customerId: string, productId: number, quantity: number): void;
  clearCart(customerId: string): void;

  // Orders
  createOrder(input: NewOrder): Order;
  getOrder(id: number): Order | undefined;
  updateOrderStatus(id: number, status: OrderStatus, updatedAt: string): Order | undefined;
  listOrdersByCustomer(customerId: string, limit: number): Order[];
  /** Orders whose createdAt is in [fromIso, toIso). */
  listOrdersBetween(fromIso: string, toIso: string): Order[];

  // Per-user conversation state (checkout / admin wizards), JSON-serialisable.
  getState(key: string): unknown;
  setState(key: string, value: unknown): void;

  close(): void;
}
