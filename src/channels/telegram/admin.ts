import { Composer, InlineKeyboard } from 'grammy';
import { CatalogFormatError, parseCatalog, parsePrice, type ParseResult } from '../../core/catalog-import.js';
import { formatOrderNumber, formatPrice } from '../../core/format.js';
import { allTranslations, t } from '../../core/i18n/index.js';
import {
  adminOrderCard,
  escapeHtml,
  reportText,
  statusChangedText,
  statusLabel,
  todaysOrdersText,
} from '../../core/messages.js';
import { InvalidTransitionError, isFinal } from '../../core/order-status.js';
import { ORDER_STATUSES, type OrderStatus } from '../../core/types.js';
import type { BotContext, ChatState, Deps } from './context.js';
import { readCatalogFromDataDir } from '../../storage/catalog-file.js';
import { cancelFlow, safeEdit } from './customer.js';
import {
  adminCategoryPicker,
  adminMenu,
  adminProductPicker,
  mainMenu,
  orderActionsKeyboard,
  skipKeyboard,
} from './keyboards.js';

const HTML = { parse_mode: 'HTML' } as const;
const MAX_IMPORT_BYTES = 1_000_000;
const PASS_THROUGH = new Set(
  (['menu.products', 'menu.cart', 'menu.orders', 'menu.contact', 'btn.cancel'] as const).flatMap((k) =>
    allTranslations(k),
  ),
);

function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

async function reportImport(ctx: BotContext, deps: Deps, fileName: string, text: string): Promise<void> {
  let parsed: ParseResult;
  try {
    parsed = parseCatalog(fileName, text);
  } catch (e) {
    const msg = e instanceof CatalogFormatError ? e.message : String(e);
    await ctx.reply(ctx.t('admin.import.failed', { error: escapeHtml(msg) }), HTML);
    return;
  }
  const summary = deps.shop.importCatalog(parsed.rows);
  await ctx.reply(ctx.t('admin.import.done', { ...summary }));
  if (parsed.errors.length) {
    await ctx.reply(
      ctx.t('admin.import.errors', {
        count: parsed.errors.length,
        errors: escapeHtml(parsed.errors.slice(0, 15).join('\n')),
      }),
      HTML,
    );
  }
}

async function promptAddStep(ctx: BotContext, deps: Deps, state: Extract<ChatState, { kind: 'addProduct' }>) {
  switch (state.step) {
    case 'category':
      return ctx.reply(ctx.t('admin.add.category'), {
        reply_markup: adminCategoryPicker(ctx.lang, deps.shop.repo.listCategories()),
      });
    case 'name':
      return ctx.reply(ctx.t('admin.add.name'));
    case 'price':
      return ctx.reply(ctx.t('admin.add.price'));
    case 'description':
      return ctx.reply(ctx.t('admin.add.description'), { reply_markup: skipKeyboard(ctx.lang, 'a:skip') });
    case 'photo':
      return ctx.reply(ctx.t('admin.add.photo'), { reply_markup: skipKeyboard(ctx.lang, 'a:skip') });
  }
}

async function finishAddProduct(
  ctx: BotContext,
  deps: Deps,
  state: Extract<ChatState, { kind: 'addProduct' }>,
  photo: string,
) {
  const { category, name, price, description } = state.draft;
  ctx.setState(undefined);
  if (!category || !name || price === undefined) return cancelFlow(ctx);
  const product = deps.shop.addProduct({ categoryName: category, name, price, description, photo });
  await ctx.reply(ctx.t('admin.add.saved', { name: escapeHtml(product.name) }), {
    reply_markup: mainMenu(ctx.lang),
    ...HTML,
  });
}

/**
 * Shop-owner handlers. Mounted behind an admin filter: updates from anyone not in
 * ADMIN_IDS never reach this composer (admin commands are silently ignored).
 */
export function adminHandlers(deps: Deps): Composer<BotContext> {
  const c = new Composer<BotContext>();

  c.command('admin', async (ctx) => {
    await ctx.reply(ctx.t('admin.menu', { shop: escapeHtml(deps.settings.shopName) }), {
      reply_markup: adminMenu(ctx.lang),
      ...HTML,
    });
  });
  c.callbackQuery('a:menu', async (ctx) => {
    await ctx.answerCallbackQuery();
    await safeEdit(() =>
      ctx.editMessageText(ctx.t('admin.menu', { shop: escapeHtml(deps.settings.shopName) }), {
        reply_markup: adminMenu(ctx.lang),
        ...HTML,
      }),
    );
  });
  c.callbackQuery('a:cancel', async (ctx) => {
    await ctx.answerCallbackQuery();
    await cancelFlow(ctx);
  });

  // ── Reports & orders ──
  const sendReport = async (ctx: BotContext) => {
    await ctx.reply(reportText(ctx.lang, deps.shop.dailyReport(), deps.shop.currentTime()), HTML);
  };
  c.command('report', sendReport);
  c.callbackQuery('a:report', async (ctx) => {
    await ctx.answerCallbackQuery();
    await sendReport(ctx);
  });

  const sendToday = async (ctx: BotContext) => {
    const orders = deps.shop.todaysOrders();
    const kb = new InlineKeyboard();
    orders
      .filter((o) => !isFinal(o.status))
      .forEach((o, i) => {
        kb.text(ctx.t('admin.btn.manage', { number: formatOrderNumber(o.number) }), `a:o:${o.id}`);
        if (i % 2 === 1) kb.row();
      });
    await ctx.reply(todaysOrdersText(ctx.lang, orders, deps.shop.currentTime()), {
      reply_markup: kb.inline_keyboard.flat().length ? kb : undefined,
      ...HTML,
    });
  };
  c.command('today', sendToday);
  c.callbackQuery('a:today', async (ctx) => {
    await ctx.answerCallbackQuery();
    await sendToday(ctx);
  });

  c.callbackQuery(/^a:o:(\d+)$/, async (ctx) => {
    const order = deps.shop.getOrder(Number(ctx.match[1]));
    if (!order) return ctx.answerCallbackQuery({ text: ctx.t('admin.orderNotFound') });
    await ctx.answerCallbackQuery();
    await ctx.reply(adminOrderCard(ctx.lang, order), {
      reply_markup: orderActionsKeyboard(ctx.lang, order),
      ...HTML,
    });
  });

  c.callbackQuery(/^a:os:(\d+):(\w+)$/, async (ctx) => {
    const orderId = Number(ctx.match[1]);
    const to = ctx.match[2] as OrderStatus;
    if (!ORDER_STATUSES.includes(to)) return ctx.answerCallbackQuery();
    let order;
    try {
      order = deps.shop.setOrderStatus(orderId, to);
    } catch (e) {
      if (!(e instanceof InvalidTransitionError)) throw e;
      await ctx.answerCallbackQuery({
        text: ctx.t('admin.badTransition', { status: statusLabel(ctx.lang, e.from) }),
      });
      const current = deps.shop.getOrder(orderId);
      if (current) {
        await safeEdit(() =>
          ctx.editMessageText(adminOrderCard(ctx.lang, current), {
            reply_markup: orderActionsKeyboard(ctx.lang, current),
            ...HTML,
          }),
        );
      }
      return;
    }
    if (!order) return ctx.answerCallbackQuery({ text: ctx.t('admin.orderNotFound') });
    await ctx.answerCallbackQuery({
      text: ctx.t('admin.statusUpdated', { status: statusLabel(ctx.lang, to) }),
    });
    await safeEdit(() =>
      ctx.editMessageText(adminOrderCard(ctx.lang, order), {
        reply_markup: orderActionsKeyboard(ctx.lang, order),
        ...HTML,
      }),
    );
    const customer = deps.shop.repo.getCustomer(order.customerId);
    if (customer) {
      try {
        await deps.hub.notify(customer, statusChangedText(customer.lang, order));
      } catch (e) {
        console.error('could not notify customer:', e instanceof Error ? e.message : e);
      }
    }
  });

  // ── Add product wizard ──
  c.callbackQuery('a:add', async (ctx) => {
    await ctx.answerCallbackQuery();
    const state: ChatState = { kind: 'addProduct', step: 'category', draft: {} };
    ctx.setState(state);
    await promptAddStep(ctx, deps, state);
  });
  c.callbackQuery(/^a:addcat:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const state = ctx.getState();
    const category = deps.shop.repo.getCategory(Number(ctx.match[1]));
    if (state?.kind !== 'addProduct' || state.step !== 'category' || !category) return;
    const next: ChatState = { ...state, step: 'name', draft: { ...state.draft, category: category.name } };
    ctx.setState(next);
    await promptAddStep(ctx, deps, next);
  });
  c.callbackQuery('a:skip', async (ctx) => {
    await ctx.answerCallbackQuery();
    const state = ctx.getState();
    if (state?.kind !== 'addProduct') return;
    if (state.step === 'description') {
      const next: ChatState = { ...state, step: 'photo', draft: { ...state.draft, description: '' } };
      ctx.setState(next);
      await promptAddStep(ctx, deps, next);
    } else if (state.step === 'photo') {
      await finishAddProduct(ctx, deps, state, '');
    }
  });

  // ── Edit price / toggle / delete ──
  const pick = (action: 'pp' | 'pt' | 'pd') => async (ctx: BotContext) => {
    await ctx.answerCallbackQuery();
    const products = deps.shop.listProducts();
    if (products.length === 0) return ctx.reply(ctx.t('admin.noProducts'));
    await ctx.reply(ctx.t('admin.pickProduct'), {
      reply_markup: adminProductPicker(ctx.lang, products, action),
    });
  };
  c.callbackQuery('a:price', pick('pp'));
  c.callbackQuery('a:toggle', pick('pt'));
  c.callbackQuery('a:del', pick('pd'));

  c.callbackQuery(/^a:pp:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const product = deps.shop.getProduct(Number(ctx.match[1]));
    if (!product) return ctx.reply(ctx.t('catalog.notFound'));
    ctx.setState({ kind: 'editPrice', productId: product.id });
    await ctx.reply(
      ctx.t('admin.edit.askPrice', {
        name: escapeHtml(product.name),
        price: formatPrice(product.price, ctx.lang),
      }),
      HTML,
    );
  });

  c.callbackQuery(/^a:pt:(\d+)$/, async (ctx) => {
    const product = deps.shop.toggleAvailability(Number(ctx.match[1]));
    if (!product) return ctx.answerCallbackQuery({ text: ctx.t('catalog.notFound') });
    await ctx.answerCallbackQuery({
      text: ctx.t('admin.toggle.done', {
        name: product.name,
        availability: ctx.t(product.available ? 'catalog.available' : 'catalog.unavailable'),
      }),
    });
    await safeEdit(() =>
      ctx.editMessageReplyMarkup({
        reply_markup: adminProductPicker(ctx.lang, deps.shop.listProducts(), 'pt'),
      }),
    );
  });

  c.callbackQuery(/^a:pd:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const product = deps.shop.getProduct(Number(ctx.match[1]));
    if (!product) return ctx.reply(ctx.t('catalog.notFound'));
    await ctx.reply(ctx.t('admin.delete.confirm', { name: escapeHtml(product.name) }), {
      reply_markup: new InlineKeyboard()
        .text(t(ctx.lang, 'btn.confirm'), `a:pdy:${product.id}`)
        .text(t(ctx.lang, 'btn.cancel'), 'a:menu'),
      ...HTML,
    });
  });
  c.callbackQuery(/^a:pdy:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const product = deps.shop.getProduct(Number(ctx.match[1]));
    if (!product) return;
    deps.shop.deleteProduct(product.id);
    await safeEdit(() =>
      ctx.editMessageText(ctx.t('admin.delete.done', { name: escapeHtml(product.name) }), HTML),
    );
  });

  // ── Catalog import ──
  c.callbackQuery('a:import', async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.reply(ctx.t('admin.import.help'));
  });
  c.command('import', async (ctx) => {
    const found = readCatalogFromDataDir(deps.settings.dataDir);
    if (!found) return ctx.reply(ctx.t('admin.import.noFile'));
    await reportImport(ctx, deps, found.file, found.text);
  });
  c.on('message:document', async (ctx, next) => {
    const doc = ctx.message.document;
    const name = doc.file_name ?? '';
    if (!/\.(json|csv)$/i.test(name)) {
      await ctx.reply(ctx.t('admin.import.badType'));
      return;
    }
    if ((doc.file_size ?? 0) > MAX_IMPORT_BYTES) {
      await ctx.reply(ctx.t('admin.import.tooLarge'));
      return;
    }
    if (!deps.downloadFile) return next();
    let text: string;
    try {
      text = await deps.downloadFile(doc.file_id);
    } catch (e) {
      await ctx.reply(ctx.t('admin.import.failed', { error: escapeHtml(String(e)) }), HTML);
      return;
    }
    await reportImport(ctx, deps, name, text);
  });

  // ── Wizard input (text / photo) ──
  c.on('message:photo', async (ctx, next) => {
    const state = ctx.getState();
    if (state?.kind !== 'addProduct' || state.step !== 'photo') return next();
    const largest = ctx.message.photo.at(-1);
    await finishAddProduct(ctx, deps, state, largest?.file_id ?? '');
  });

  c.on('message:text', async (ctx, next) => {
    const text = ctx.message.text;
    const state = ctx.getState();
    if (!state || text.startsWith('/') || state.kind === 'checkout') return next();
    // Main-menu and cancel buttons are handled (and end the wizard) in the customer handler.
    if (PASS_THROUGH.has(text.trim())) return next();

    if (state.kind === 'editPrice') {
      const price = parsePrice(text);
      if (price === undefined) return ctx.reply(ctx.t('admin.invalidPrice'));
      ctx.setState(undefined);
      const product = deps.shop.updatePrice(state.productId, price);
      if (!product) return ctx.reply(ctx.t('catalog.notFound'));
      await ctx.reply(
        ctx.t('admin.edit.saved', {
          name: escapeHtml(product.name),
          price: formatPrice(product.price, ctx.lang),
        }),
        HTML,
      );
      return;
    }

    // addProduct
    const value = cleanText(text);
    if (state.step === 'price') {
      const price = parsePrice(text);
      if (price === undefined) return ctx.reply(ctx.t('admin.invalidPrice'));
      const nextState: ChatState = { ...state, step: 'description', draft: { ...state.draft, price } };
      ctx.setState(nextState);
      return promptAddStep(ctx, deps, nextState);
    }
    if (value.length < 1) return ctx.reply(ctx.t('admin.invalidText'));
    if (state.step === 'photo') return promptAddStep(ctx, deps, state);
    const step =
      state.step === 'category' ? 'name'
      : state.step === 'name' ? 'price'
      : 'photo';
    const field =
      state.step === 'category' ? 'category'
      : state.step === 'name' ? 'name'
      : 'description';
    const nextState: ChatState = { ...state, step, draft: { ...state.draft, [field]: value } };
    ctx.setState(nextState);
    return promptAddStep(ctx, deps, nextState);
  });

  return c;
}
