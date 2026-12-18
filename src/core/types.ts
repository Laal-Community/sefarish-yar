/**
 * Channel-agnostic domain types for Sefarish-Yar.
 * Nothing in src/core may import from a channel adapter (Telegram, WhatsApp, ...).
 */

export type Lang = 'fa' | 'ps';
export const LANGS: readonly Lang[] = ['fa', 'ps'] as const;

export function isLang(value: unknown): value is Lang {
  return value === 'fa' || value === 'ps';
}

/** Messaging channel a customer reached the shop through. */
export type ChannelId = 'telegram' | 'whatsapp';

export interface Category {
  id: number;
  name: string;
  sort: number;
}

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  /** Price in whole Afghanis (AFN). */
  price: number;
  /** Telegram file_id or an https URL; empty when there is no photo. */
  photo: string;
  available: boolean;
}

export interface Customer {
  /** Stable id across channels, e.g. "telegram:123456". */
  id: string;
  channel: ChannelId;
  /** Id of the user/chat inside the channel (Telegram chat id, WhatsApp phone). */
  externalId: string;
  lang: Lang;
  name: string;
  phone: string;
}

export interface CartLine {
  productId: number;
  quantity: number;
}

export type Fulfillment = 'delivery' | 'pickup';

export type OrderStatus = 'new' | 'accepted' | 'sending' | 'delivered' | 'cancelled';
export const ORDER_STATUSES: readonly OrderStatus[] = [
  'new',
  'accepted',
  'sending',
  'delivered',
  'cancelled',
] as const;

export interface OrderItem {
  productId: number;
  /** Snapshot of the product name at order time. */
  name: string;
  /** Snapshot of the unit price at order time (AFN). */
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: number;
  /** Short human-facing order number, e.g. 1001. */
  number: number;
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
  status: OrderStatus;
  /** ISO-8601 UTC timestamp. */
  createdAt: string;
  updatedAt: string;
}

export interface NewProduct {
  categoryId: number;
  name: string;
  description?: string;
  price: number;
  photo?: string;
  available?: boolean;
}
