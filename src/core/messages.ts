/**
 * Channel-agnostic message rendering. Output uses a tiny HTML subset (<b>) that Telegram
 * understands; other channels convert it (see channels/whatsapp/README note).
 */
import type { CartTotals } from './cart.js';
import type { CheckoutDraft } from './checkout.js';
import { formatDate, formatDateTime, formatOrderNumber, formatPrice, formatTime } from './format.js';
import { t } from './i18n/index.js';
import type { DailyReport } from './report.js';
import type { Lang, Order, OrderStatus, Product } from './types.js';

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function statusLabel(lang: Lang, status: OrderStatus): string {
  return t(lang, `status.${status}`);
}

export function productCard(lang: Lang, p: Product, inCart: number): string {
  const lines = [
    t(lang, 'catalog.product', {
      name: escapeHtml(p.name),
      description: escapeHtml(p.description),
      price: formatPrice(p.price, lang),
      availability: t(lang, p.available ? 'catalog.available' : 'catalog.unavailable'),
    }).replace(/\n\n/g, '\n'),
  ];
  if (inCart > 0) lines.push(t(lang, 'catalog.inCart', { qty: inCart }));
  return lines.join('\n');
}

function totalsBlock(lang: Lang, subtotal: number, deliveryFee: number, total: number): string {
  const rows = [t(lang, 'cart.subtotal', { amount: formatPrice(subtotal, lang) })];
  if (deliveryFee > 0) rows.push(t(lang, 'cart.deliveryFee', { amount: formatPrice(deliveryFee, lang) }));
  rows.push(t(lang, 'cart.total', { amount: formatPrice(total, lang) }));
  return rows.join('\n');
}

export function cartLines(lang: Lang, totals: CartTotals): string {
  return totals.lines
    .map((l) =>
      t(lang, 'cart.line', {
        name: escapeHtml(l.product.name),
        qty: l.quantity,
        price: formatPrice(l.product.price, lang),
        total: formatPrice(l.lineTotal, lang),
      }),
    )
    .join('\n');
}

export function cartText(lang: Lang, totals: CartTotals): string {
  if (totals.lines.length === 0) return t(lang, 'cart.empty');
  return [
    t(lang, 'cart.title'),
    '',
    cartLines(lang, totals),
    '',
    totalsBlock(lang, totals.subtotal, totals.deliveryFee, totals.total),
  ].join('\n');
}

function detailParams(
  lang: Lang,
  d: { name?: string; phone?: string; fulfillment?: 'delivery' | 'pickup'; address?: string; note?: string },
) {
  return {
    name: escapeHtml(d.name ?? ''),
    phone: d.phone ?? '',
    fulfillment: d.fulfillment ? t(lang, `fulfillment.${d.fulfillment}`) : '',
    address:
      d.fulfillment === 'delivery' && d.address ?
        t(lang, 'checkout.addressLine', { address: escapeHtml(d.address) })
      : '',
    note: d.note ? t(lang, 'checkout.noteLine', { note: escapeHtml(d.note) }) : '',
  };
}

export function checkoutSummary(lang: Lang, totals: CartTotals, draft: CheckoutDraft): string {
  return t(lang, 'checkout.summary', {
    items: cartLines(lang, totals),
    totals: totalsBlock(lang, totals.subtotal, totals.deliveryFee, totals.total),
    ...detailParams(lang, draft),
  });
}

function orderItems(lang: Lang, order: Order): string {
  return order.items
    .map((it) =>
      t(lang, 'cart.line', {
        name: escapeHtml(it.name),
        qty: it.quantity,
        price: formatPrice(it.unitPrice, lang),
        total: formatPrice(it.unitPrice * it.quantity, lang),
      }),
    )
    .join('\n');
}

/** Full order card for the shop owner. `fresh` = the first "new order" notification. */
export function adminOrderCard(lang: Lang, order: Order, fresh = false): string {
  const params = {
    number: formatOrderNumber(order.number),
    status: statusLabel(lang, order.status),
    date: formatDateTime(new Date(order.createdAt)),
    items: orderItems(lang, order),
    totals: totalsBlock(lang, order.subtotal, order.deliveryFee, order.total),
    ...detailParams(lang, order),
  };
  return t(lang, fresh ? 'admin.newOrder' : 'admin.orderCard', params);
}

export function customerOrdersText(lang: Lang, orders: Order[]): string {
  if (orders.length === 0) return t(lang, 'orders.none');
  const rows = orders.map((o) =>
    t(lang, 'orders.line', {
      number: formatOrderNumber(o.number),
      date: formatDateTime(new Date(o.createdAt)),
      total: formatPrice(o.total, lang),
      status: statusLabel(lang, o.status),
    }),
  );
  return [t(lang, 'orders.title'), '', rows.join('\n\n')].join('\n');
}

export function statusChangedText(lang: Lang, order: Order): string {
  return t(lang, 'orders.statusChanged', {
    number: formatOrderNumber(order.number),
    status: statusLabel(lang, order.status),
  });
}

export function todaysOrdersText(lang: Lang, orders: Order[], now: Date): string {
  if (orders.length === 0) return t(lang, 'admin.today.none');
  const rows = orders.map((o) =>
    t(lang, 'admin.today.line', {
      number: formatOrderNumber(o.number),
      time: formatTime(new Date(o.createdAt)),
      name: escapeHtml(o.name),
      total: formatPrice(o.total, lang),
      status: statusLabel(lang, o.status),
    }),
  );
  return [t(lang, 'admin.today.title', { date: formatDate(now) }), '', ...rows].join('\n');
}

export function reportText(lang: Lang, report: DailyReport, now: Date): string {
  const top =
    report.top.length ?
      report.top
        .map((x) => t(lang, 'admin.report.topLine', { name: escapeHtml(x.name), qty: x.quantity }))
        .join('\n')
    : t(lang, 'admin.report.noTop');
  return t(lang, 'admin.report', {
    date: formatDate(now),
    count: report.count,
    cancelled: report.cancelled,
    delivered: report.delivered,
    sales: formatPrice(report.sales, lang),
    average: formatPrice(report.average, lang),
    top,
  });
}
