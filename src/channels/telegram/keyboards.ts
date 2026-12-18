import { InlineKeyboard, Keyboard } from 'grammy';
import type { CartTotals } from '../../core/cart.js';
import { formatNumber, formatPrice, toPersianDigits } from '../../core/format.js';
import { t } from '../../core/i18n/index.js';
import { nextStatuses } from '../../core/order-status.js';
import type { Category, Lang, Order, OrderStatus, Product } from '../../core/types.js';

export function languageKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text(t('fa', 'lang.fa'), 'lang:fa').text(t('ps', 'lang.ps'), 'lang:ps');
}

export function mainMenu(lang: Lang): Keyboard {
  return new Keyboard()
    .text(t(lang, 'menu.products'))
    .text(t(lang, 'menu.cart'))
    .row()
    .text(t(lang, 'menu.orders'))
    .text(t(lang, 'menu.contact'))
    .resized();
}

export function categoriesKeyboard(categories: Category[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  categories.forEach((c, i) => {
    kb.text(c.name, `cat:${c.id}`);
    if (i % 2 === 1) kb.row();
  });
  return kb;
}

export function productListKeyboard(lang: Lang, products: Product[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const p of products) {
    const mark = p.available ? '' : '⛔️ ';
    kb.text(`${mark}${p.name} — ${formatPrice(p.price, lang)}`, `p:${p.id}`).row();
  }
  return kb.text(t(lang, 'btn.back'), 'cats').text(t(lang, 'btn.viewCart'), 'cart');
}

export function productKeyboard(lang: Lang, p: Product, qty: number): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (p.available || qty > 0) {
    kb.text('➖', `q:${p.id}:-1`).text(toPersianDigits(qty), 'noop').text('➕', `q:${p.id}:1`).row();
  }
  return kb.text(t(lang, 'btn.viewCart'), 'cart').text(t(lang, 'btn.back'), `cat:${p.categoryId}`);
}

export function cartKeyboard(lang: Lang, totals: CartTotals): InlineKeyboard | undefined {
  if (totals.lines.length === 0) return undefined;
  const kb = new InlineKeyboard();
  for (const l of totals.lines) {
    kb.text('➖', `cq:${l.product.id}:-1`)
      .text(`${l.product.name} × ${formatNumber(l.quantity)}`, 'noop')
      .text('➕', `cq:${l.product.id}:1`)
      .row();
  }
  return kb.text(t(lang, 'btn.checkout'), 'co').row().text(t(lang, 'btn.clearCart'), 'cart:clear');
}

export function cancelReplyKeyboard(lang: Lang, suggestion?: string): Keyboard {
  const kb = new Keyboard();
  if (suggestion) kb.text(suggestion).row();
  return kb.text(t(lang, 'btn.cancel')).resized().oneTime();
}

export function phoneKeyboard(lang: Lang): Keyboard {
  return new Keyboard()
    .requestContact(t(lang, 'checkout.sharePhone'))
    .row()
    .text(t(lang, 'btn.cancel'))
    .resized()
    .oneTime();
}

export function fulfillmentKeyboard(lang: Lang): InlineKeyboard {
  return new InlineKeyboard()
    .text(t(lang, 'checkout.delivery'), 'ful:delivery')
    .row()
    .text(t(lang, 'checkout.pickup'), 'ful:pickup');
}

export function skipKeyboard(lang: Lang, data = 'skip'): InlineKeyboard {
  return new InlineKeyboard().text(t(lang, 'btn.skip'), data);
}

export function confirmKeyboard(lang: Lang): InlineKeyboard {
  return new InlineKeyboard().text(t(lang, 'btn.confirm'), 'co:ok').text(t(lang, 'btn.cancel'), 'co:no');
}

// ── Admin ───────────────────────────────────────────────────────────────

export function adminMenu(lang: Lang): InlineKeyboard {
  return new InlineKeyboard()
    .text(t(lang, 'admin.btn.addProduct'), 'a:add')
    .text(t(lang, 'admin.btn.editPrice'), 'a:price')
    .row()
    .text(t(lang, 'admin.btn.toggle'), 'a:toggle')
    .text(t(lang, 'admin.btn.delete'), 'a:del')
    .row()
    .text(t(lang, 'admin.btn.todayOrders'), 'a:today')
    .text(t(lang, 'admin.btn.report'), 'a:report')
    .row()
    .text(t(lang, 'admin.btn.import'), 'a:import');
}

const STATUS_BUTTON: Record<OrderStatus, Parameters<typeof t>[1] | undefined> = {
  new: undefined,
  accepted: 'admin.btn.accept',
  sending: 'admin.btn.sending',
  delivered: 'admin.btn.delivered',
  cancelled: 'admin.btn.cancel',
};

export function orderActionsKeyboard(lang: Lang, order: Order): InlineKeyboard | undefined {
  const next = nextStatuses(order.status);
  if (next.length === 0) return undefined;
  const kb = new InlineKeyboard();
  for (const status of next) {
    const key = order.status === 'new' && status === 'cancelled' ? 'admin.btn.reject' : STATUS_BUTTON[status];
    if (key) kb.text(t(lang, key), `a:os:${order.id}:${status}`);
  }
  return kb;
}

export function adminProductPicker(
  lang: Lang,
  products: Product[],
  action: 'pp' | 'pt' | 'pd',
): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const p of products) {
    const label =
      action === 'pt' ?
        `${p.available ? '✅' : '⛔️'} ${p.name}`
      : `${p.name} — ${formatPrice(p.price, lang)}`;
    kb.text(label, `a:${action}:${p.id}`).row();
  }
  return kb.text(t(lang, 'btn.back'), 'a:menu');
}

export function adminCategoryPicker(lang: Lang, categories: Category[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  categories.forEach((c, i) => {
    kb.text(c.name, `a:addcat:${c.id}`);
    if (i % 2 === 1) kb.row();
  });
  return kb.row().text(t(lang, 'btn.cancel'), 'a:cancel');
}
