import { Composer, GrammyError } from 'grammy';
import type { InlineKeyboard } from 'grammy';
import {
  applyCheckoutInput,
  startCheckout,
  type CheckoutError,
  type CheckoutInput,
  type CheckoutState,
} from '../../core/checkout.js';
import { formatOrderNumber } from '../../core/format.js';
import { allTranslations, t } from '../../core/i18n/index.js';
import {
  adminOrderCard,
  cartText,
  checkoutSummary,
  customerOrdersText,
  escapeHtml,
  productCard,
} from '../../core/messages.js';
import { isLang } from '../../core/types.js';
import type { BotContext, Deps } from './context.js';
import {
  cancelReplyKeyboard,
  cartKeyboard,
  categoriesKeyboard,
  confirmKeyboard,
  fulfillmentKeyboard,
  languageKeyboard,
  mainMenu,
  orderActionsKeyboard,
  phoneKeyboard,
  productKeyboard,
  productListKeyboard,
  skipKeyboard,
} from './keyboards.js';

const HTML = { parse_mode: 'HTML' } as const;

/** Ignore "message is not modified" when re-rendering the same content. */
export async function safeEdit(fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof GrammyError && e.description.includes('message is not modified')) return;
    throw e;
  }
}

/** Edit the message a callback came from (text or photo caption). */
async function editCallbackMessage(ctx: BotContext, text: string, markup?: InlineKeyboard): Promise<void> {
  const msg = ctx.callbackQuery?.message;
  await safeEdit(() =>
    msg && 'photo' in msg && msg.photo ?
      ctx.editMessageCaption({ caption: text, reply_markup: markup, ...HTML })
    : ctx.editMessageText(text, { reply_markup: markup, ...HTML }),
  );
}

function isLabel(text: string, key: Parameters<typeof allTranslations>[0]): boolean {
  return allTranslations(key).includes(text.trim());
}

export async function showMainMenu(ctx: BotContext, key: 'welcome' | 'menu.hint' = 'welcome'): Promise<void> {
  await ctx.reply(ctx.t(key, { shop: escapeHtml(ctx.shopName) }), {
    reply_markup: mainMenu(ctx.lang),
    ...HTML,
  });
}

async function showCategories(ctx: BotContext, deps: Deps, edit: boolean): Promise<void> {
  const categories = deps.shop.browseCategories();
  const text = categories.length ? ctx.t('catalog.chooseCategory') : ctx.t('catalog.empty');
  const markup = categories.length ? categoriesKeyboard(categories) : undefined;
  if (edit) await editCallbackMessage(ctx, text, markup);
  else await ctx.reply(text, { reply_markup: markup, ...HTML });
}

async function showCart(ctx: BotContext, deps: Deps, edit: boolean): Promise<void> {
  const totals = deps.shop.cartTotals(ctx.customer.id);
  const text = cartText(ctx.lang, totals);
  const markup = cartKeyboard(ctx.lang, totals);
  if (edit) await editCallbackMessage(ctx, text, markup);
  else await ctx.reply(text, { reply_markup: markup, ...HTML });
}

async function promptCheckoutStep(ctx: BotContext, deps: Deps, state: CheckoutState): Promise<void> {
  const lang = ctx.lang;
  switch (state.step) {
    case 'name':
      await ctx.reply(ctx.t('checkout.askName'), {
        reply_markup: cancelReplyKeyboard(lang, ctx.customer.name || ctx.from?.first_name),
      });
      return;
    case 'phone':
      await ctx.reply(ctx.t('checkout.askPhone'), { reply_markup: phoneKeyboard(lang) });
      return;
    case 'fulfillment':
      await ctx.reply(ctx.t('checkout.askFulfillment'), { reply_markup: fulfillmentKeyboard(lang) });
      return;
    case 'address':
      await ctx.reply(ctx.t('checkout.askAddress'), { reply_markup: cancelReplyKeyboard(lang) });
      return;
    case 'note':
      await ctx.reply(ctx.t('checkout.askNote'), { reply_markup: skipKeyboard(lang) });
      return;
    case 'confirm': {
      const totals = deps.shop.cartTotals(ctx.customer.id, state.draft.fulfillment);
      if (totals.lines.length === 0) {
        ctx.setState(undefined);
        await ctx.reply(ctx.t('checkout.cartChanged'), { reply_markup: mainMenu(lang) });
        return;
      }
      await ctx.reply(checkoutSummary(lang, totals, state.draft), {
        reply_markup: confirmKeyboard(lang),
        ...HTML,
      });
    }
  }
}

const ERROR_KEY: Record<
  CheckoutError,
  'checkout.invalidName' | 'checkout.invalidPhone' | 'admin.invalidText'
> = {
  invalidName: 'checkout.invalidName',
  invalidPhone: 'checkout.invalidPhone',
  invalidText: 'admin.invalidText',
  unexpected: 'admin.invalidText',
};

/** Feed one input into the checkout state machine and prompt for what comes next. */
async function advanceCheckout(ctx: BotContext, deps: Deps, input: CheckoutInput): Promise<void> {
  const state = ctx.getState();
  if (state?.kind !== 'checkout') return;
  const result = applyCheckoutInput(state, input);
  if (!result.ok) {
    if (result.error === 'unexpected') await promptCheckoutStep(ctx, deps, state);
    else await ctx.reply(ctx.t(ERROR_KEY[result.error]));
    return;
  }
  ctx.setState({ kind: 'checkout', ...result.state });
  // Restore the main menu once we no longer need a custom reply keyboard.
  if (state.step === 'phone')
    await ctx.reply(ctx.t('checkout.phoneSaved'), { reply_markup: mainMenu(ctx.lang) });
  await promptCheckoutStep(ctx, deps, result.state);
}

export async function cancelFlow(ctx: BotContext): Promise<void> {
  const state = ctx.getState();
  ctx.setState(undefined);
  const key = state?.kind === 'checkout' ? 'checkout.cancelled' : 'admin.cancelled';
  await ctx.reply(ctx.t(key), { reply_markup: mainMenu(ctx.lang) });
}

export function customerHandlers(deps: Deps): Composer<BotContext> {
  const c = new Composer<BotContext>();

  c.command('start', async (ctx) => {
    ctx.setState(undefined);
    await ctx.reply(t('fa', 'lang.choose'), { reply_markup: languageKeyboard() });
  });
  c.command(['language', 'lang'], async (ctx) => {
    await ctx.reply(t('fa', 'lang.choose'), { reply_markup: languageKeyboard() });
  });
  c.command('cancel', cancelFlow);
  c.command('menu', (ctx) => showMainMenu(ctx));
  c.command('cart', (ctx) => showCart(ctx, deps, false));
  c.command('orders', (ctx) =>
    ctx.reply(customerOrdersText(ctx.lang, deps.shop.customerOrders(ctx.customer.id)), HTML),
  );

  c.callbackQuery(/^lang:(fa|ps)$/, async (ctx) => {
    const lang = ctx.match[1];
    if (!isLang(lang)) return;
    ctx.customer = deps.shop.setLanguage(ctx.customer, lang);
    ctx.lang = lang;
    await ctx.answerCallbackQuery();
    await safeEdit(() => ctx.editMessageText(ctx.t('lang.saved')));
    await showMainMenu(ctx);
  });

  c.callbackQuery('noop', (ctx) => ctx.answerCallbackQuery());

  // ── Catalog ──
  c.callbackQuery('cats', async (ctx) => {
    await ctx.answerCallbackQuery();
    await showCategories(ctx, deps, !ctx.callbackQuery.message || !('photo' in ctx.callbackQuery.message));
  });

  c.callbackQuery(/^cat:(\d+)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const categoryId = Number(ctx.match[1]);
    const products = deps.shop.listProducts(categoryId);
    const category = deps.shop.repo.getCategory(categoryId);
    const text =
      products.length && category ?
        ctx.t('catalog.chooseProduct', { category: escapeHtml(category.name) })
      : ctx.t('catalog.categoryEmpty');
    const markup = productListKeyboard(ctx.lang, products);
    const msg = ctx.callbackQuery.message;
    if (msg && 'photo' in msg && msg.photo) {
      // A photo card can't become a text message; send a fresh list instead.
      await ctx.reply(text, { reply_markup: markup, ...HTML });
    } else {
      await editCallbackMessage(ctx, text, markup);
    }
  });

  c.callbackQuery(/^p:(\d+)$/, async (ctx) => {
    const product = deps.shop.getProduct(Number(ctx.match[1]));
    if (!product) {
      await ctx.answerCallbackQuery({ text: ctx.t('catalog.notFound') });
      return;
    }
    await ctx.answerCallbackQuery();
    const qty = deps.shop.cartQuantity(ctx.customer.id, product.id);
    const text = productCard(ctx.lang, product, qty);
    const markup = productKeyboard(ctx.lang, product, qty);
    if (product.photo)
      await ctx.replyWithPhoto(product.photo, { caption: text, reply_markup: markup, ...HTML });
    else await ctx.reply(text, { reply_markup: markup, ...HTML });
  });

  c.callbackQuery(/^(q|cq):(\d+):(-?1)$/, async (ctx) => {
    const [, where, id, delta] = ctx.match;
    const productId = Number(id);
    const result = deps.shop.changeCart(ctx.customer.id, productId, Number(delta));
    if (!result.ok) {
      await ctx.answerCallbackQuery({
        text: ctx.t(result.reason === 'notFound' ? 'catalog.notFound' : 'catalog.outOfStock'),
      });
      return;
    }
    await ctx.answerCallbackQuery({ text: ctx.t(Number(delta) > 0 ? 'cart.added' : 'cart.removed') });
    if (where === 'cq') {
      await showCart(ctx, deps, true);
      return;
    }
    const product = deps.shop.getProduct(productId);
    if (!product) return;
    await editCallbackMessage(
      ctx,
      productCard(ctx.lang, product, result.quantity),
      productKeyboard(ctx.lang, product, result.quantity),
    );
  });

  // ── Cart ──
  c.callbackQuery('cart', async (ctx) => {
    await ctx.answerCallbackQuery();
    await showCart(ctx, deps, false);
  });
  c.callbackQuery('cart:clear', async (ctx) => {
    deps.shop.clearCart(ctx.customer.id);
    await ctx.answerCallbackQuery({ text: ctx.t('cart.cleared') });
    await showCart(ctx, deps, true);
  });

  // ── Checkout ──
  c.callbackQuery('co', async (ctx) => {
    await ctx.answerCallbackQuery();
    if (deps.shop.cartTotals(ctx.customer.id).lines.length === 0) {
      await ctx.reply(ctx.t('cart.empty'));
      return;
    }
    const state = startCheckout();
    ctx.setState({ kind: 'checkout', ...state });
    await promptCheckoutStep(ctx, deps, state);
  });
  c.callbackQuery(/^ful:(delivery|pickup)$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    const value = ctx.match[1] === 'delivery' ? 'delivery' : 'pickup';
    await advanceCheckout(ctx, deps, { kind: 'fulfillment', value });
  });
  c.callbackQuery('skip', async (ctx) => {
    await ctx.answerCallbackQuery();
    await advanceCheckout(ctx, deps, { kind: 'skip' });
  });
  c.callbackQuery('co:no', async (ctx) => {
    await ctx.answerCallbackQuery();
    await safeEdit(() => ctx.editMessageReplyMarkup({ reply_markup: undefined }));
    await cancelFlow(ctx);
  });
  c.callbackQuery('co:ok', async (ctx) => {
    await ctx.answerCallbackQuery();
    const state = ctx.getState();
    await safeEdit(() => ctx.editMessageReplyMarkup({ reply_markup: undefined }));
    if (state?.kind !== 'checkout' || state.step !== 'confirm') return;
    const result = deps.shop.placeOrder(ctx.customer, state.draft);
    ctx.setState(undefined);
    if (!result.ok) {
      await ctx.reply(ctx.t('checkout.cartChanged'), { reply_markup: mainMenu(ctx.lang) });
      return;
    }
    const order = result.order;
    await ctx.reply(ctx.t('checkout.placed', { number: formatOrderNumber(order.number) }), {
      reply_markup: mainMenu(ctx.lang),
    });
    for (const adminId of deps.settings.adminIds) {
      const admin = deps.shop.getCustomer('telegram', adminId);
      const lang = admin?.lang ?? deps.settings.defaultLang;
      try {
        await ctx.api.sendMessage(adminId, adminOrderCard(lang, order, true), {
          reply_markup: orderActionsKeyboard(lang, order),
          ...HTML,
        });
      } catch (e) {
        // An admin who never opened the bot can't be messaged; keep going for the others.
        console.error(`could not notify admin ${adminId}:`, e instanceof Error ? e.message : e);
      }
    }
  });

  c.on('message:contact', async (ctx) => {
    if (ctx.getState()?.kind !== 'checkout') return;
    await advanceCheckout(ctx, deps, { kind: 'contact', phone: ctx.message.contact.phone_number });
  });

  return c;
}

/** Text that is not a command: main menu buttons and checkout answers. Runs after admin wizards. */
export function customerTextHandler(deps: Deps): Composer<BotContext> {
  const c = new Composer<BotContext>();
  c.on('message:text', async (ctx, next) => {
    const text = ctx.message.text;
    if (text.startsWith('/')) return next();

    if (isLabel(text, 'btn.cancel') && ctx.getState()) return cancelFlow(ctx);

    const isMenu = (['menu.products', 'menu.cart', 'menu.orders', 'menu.contact'] as const).some((k) =>
      isLabel(text, k),
    );
    if (isMenu) {
      // A main-menu button always leaves whatever flow the user was in.
      if (ctx.getState()) ctx.setState(undefined);
    } else if (ctx.getState()?.kind === 'checkout') {
      await advanceCheckout(ctx, deps, { kind: 'text', text });
      return;
    }

    if (isLabel(text, 'menu.products')) return showCategories(ctx, deps, false);
    if (isLabel(text, 'menu.cart')) return showCart(ctx, deps, false);
    if (isLabel(text, 'menu.orders')) {
      await ctx.reply(customerOrdersText(ctx.lang, deps.shop.customerOrders(ctx.customer.id)), HTML);
      return;
    }
    if (isLabel(text, 'menu.contact')) {
      const s = deps.settings;
      const lines = [ctx.t('contact.title', { shop: escapeHtml(s.shopName) })];
      if (s.shopPhone) lines.push(ctx.t('contact.phone', { phone: escapeHtml(s.shopPhone) }));
      if (s.shopAddress) lines.push(ctx.t('contact.address', { address: escapeHtml(s.shopAddress) }));
      if (s.shopHours) lines.push(ctx.t('contact.hours', { hours: escapeHtml(s.shopHours) }));
      if (s.shopPhone) lines.push('', ctx.t('contact.callHint'));
      await ctx.reply(lines.join('\n'), HTML);
      return;
    }
    await showMainMenu(ctx, 'menu.hint');
  });
  return c;
}
