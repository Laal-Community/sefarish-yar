import { Bot, type BotConfig } from 'grammy';
import { t } from '../../core/i18n/index.js';
import { RateLimiter } from '../../core/rate-limit.js';
import type { ShopService } from '../../core/shop.js';
import { adminHandlers } from './admin.js';
import type { BotContext, ChatState, Deps } from './context.js';
import { customerHandlers, customerTextHandler } from './customer.js';

export interface CreateBotOptions {
  /** Pre-filled bot info (skips getMe; used by tests). */
  botInfo?: BotConfig<BotContext>['botInfo'];
  client?: BotConfig<BotContext>['client'];
  /** Max updates per user per window before updates are dropped. */
  rateLimit?: { limit: number; windowMs: number };
}

const stateKey = (userId: number) => `telegram:${userId}`;

export function createBot(deps: Deps, opts: CreateBotOptions = {}): Bot<BotContext> {
  const { settings, shop } = deps;
  const bot = new Bot<BotContext>(settings.botToken, { botInfo: opts.botInfo, client: opts.client });
  const limiter = new RateLimiter(opts.rateLimit?.limit ?? 20, opts.rateLimit?.windowMs ?? 10_000);
  const admins = new Set(settings.adminIds);

  // Private chats only; groups and channels are ignored.
  const pm = bot.chatType('private');

  // Flood guard.
  pm.use(async (ctx, next) => {
    const id = ctx.from?.id;
    if (id === undefined) return;
    if (limiter.allow(String(id))) return next();
    if (ctx.callbackQuery)
      await ctx.answerCallbackQuery({ text: t(settings.defaultLang, 'generic.slowDown') });
  });

  // Attach customer, language, admin flag, i18n and state helpers.
  pm.use(async (ctx, next) => {
    const from = ctx.from;
    if (!from) return;
    const customer = ensure(shop, from.id, settings.defaultLang);
    ctx.customer = customer;
    ctx.lang = customer.lang;
    ctx.isAdmin = admins.has(from.id);
    ctx.shopName = settings.shopName;
    ctx.t = (key, params) => t(ctx.lang, key, params);
    ctx.getState = () => shop.repo.getState(stateKey(from.id)) as ChatState | undefined;
    ctx.setState = (state) => shop.repo.setState(stateKey(from.id), state);
    await next();
  });

  pm.use(customerHandlers(deps));
  // Admin-only: anything from a non-admin falls through and is ignored by the admin composer.
  pm.filter((ctx) => ctx.isAdmin).use(adminHandlers(deps));
  // Non-admins pressing a stale admin button get a silent answer.
  pm.callbackQuery(/^a:/, (ctx) => ctx.answerCallbackQuery());
  pm.use(customerTextHandler(deps));

  bot.catch(async (err) => {
    console.error('bot error:', err.error);
    try {
      await err.ctx.reply(t(err.ctx.lang ?? settings.defaultLang, 'generic.error'));
    } catch {
      // ignore secondary failures
    }
  });

  return bot;
}

function ensure(shop: ShopService, userId: number, lang: BotContext['lang']) {
  return shop.ensureCustomer('telegram', userId, lang);
}
