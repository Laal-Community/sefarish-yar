import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import { createBot, type CreateBotOptions } from '../src/channels/telegram/bot.js';
import type { BotContext, Deps } from '../src/channels/telegram/context.js';
import { NotificationHub } from '../src/core/channel.js';
import { ShopService } from '../src/core/shop.js';
import { SqliteRepository } from '../src/storage/sqlite.js';

const ADMIN = 999;
const CUSTOMER = 111;

interface ApiCall {
  method: string;
  payload: Record<string, unknown>;
}

let repo: SqliteRepository;
let shop: ShopService;
let bot: Bot<BotContext>;
let calls: ApiCall[];
let updateId = 0;
let messageId = 100;

function setup() {
  repo = new SqliteRepository(':memory:');
  shop = new ShopService(repo, { deliveryFee: 50, now: () => new Date('2026-12-18T06:00:00Z') });
  const hub = new NotificationHub();
  const deps: Deps = {
    shop,
    hub,
    settings: {
      botToken: 'TEST:TOKEN',
      adminIds: [ADMIN],
      shopName: 'دکان نمونه',
      defaultLang: 'fa',
      dataDir: '/nonexistent',
      shopPhone: '0799000000',
      shopAddress: '',
      shopHours: '',
    },
  };
  bot = createBot(deps, {
    botInfo: {
      id: 42,
      is_bot: true,
      first_name: 'Sefarish-Yar',
      username: 'sefarish_yar_test_bot',
      can_join_groups: false,
      can_read_all_group_messages: false,
      supports_inline_queries: false,
      can_connect_to_business: false,
      has_main_web_app: false,
    } as NonNullable<CreateBotOptions['botInfo']>,
  });
  hub.register('telegram', async (customer, text) => {
    await bot.api.sendMessage(customer.externalId, text, { parse_mode: 'HTML' });
  });
  calls = [];
  // Mocked Telegram API: record every call and return a plausible result, never hit the network.
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload: payload as Record<string, unknown> });
    const result =
      method.startsWith('send') ?
        {
          message_id: ++messageId,
          date: 0,
          chat: { id: (payload as { chat_id: number }).chat_id, type: 'private' },
        }
      : true;
    return { ok: true, result } as never;
  });
}

const user = (id: number) => ({ id, is_bot: false, first_name: id === ADMIN ? 'Owner' : 'Ahmad' });
const chat = (id: number) => ({ id, type: 'private' as const, first_name: 'x' });

function text(from: number, body: string): Update {
  const entities =
    body.startsWith('/') ?
      [{ type: 'bot_command' as const, offset: 0, length: body.split(' ')[0]!.length }]
    : undefined;
  return {
    update_id: ++updateId,
    message: { message_id: ++messageId, date: 0, chat: chat(from), from: user(from), text: body, entities },
  };
}

function contact(from: number, phone: string): Update {
  return {
    update_id: ++updateId,
    message: {
      message_id: ++messageId,
      date: 0,
      chat: chat(from),
      from: user(from),
      contact: { phone_number: phone, first_name: 'Ahmad', user_id: from },
    },
  };
}

function press(from: number, data: string): Update {
  return {
    update_id: ++updateId,
    callback_query: {
      id: String(++updateId),
      from: user(from),
      chat_instance: 'ci',
      data,
      message: { message_id: 5, date: 0, chat: chat(from), text: 'previous' },
    },
  };
}

async function send(update: Update): Promise<ApiCall[]> {
  const start = calls.length;
  await bot.handleUpdate(update);
  return calls.slice(start);
}

const texts = (cs: ApiCall[]) => cs.map((c) => String(c.payload.text ?? c.payload.caption ?? ''));
const buttons = (c: ApiCall | undefined): string[] => {
  const markup = c?.payload.reply_markup as { inline_keyboard?: { callback_data?: string }[][] } | undefined;
  return (markup?.inline_keyboard ?? []).flat().map((b) => b.callback_data ?? '');
};

beforeEach(setup);
afterEach(() => repo.close());

describe('Telegram bot flow (mocked API)', () => {
  it('lets a Pashto customer order and the shop owner accept it', async () => {
    const tea = shop.addProduct({ categoryName: 'چای و شکر', name: 'چای سبز', price: 260 });

    // /start → language choice
    let out = await send(text(CUSTOMER, '/start'));
    expect(out[0]?.method).toBe('sendMessage');
    expect(buttons(out[0])).toEqual(['lang:fa', 'lang:ps']);

    // choose Pashto → welcome with Pashto main menu
    out = await send(press(CUSTOMER, 'lang:ps'));
    expect(texts(out)).toContain('ستاسو ژبه پښتو وټاکل شوه.');
    expect(texts(out).some((t) => t.includes('دکان نمونه ته ښه راغلاست'))).toBe(true);
    expect(repo.getCustomer(`telegram:${CUSTOMER}`)?.lang).toBe('ps');

    // browse
    out = await send(text(CUSTOMER, '🛍 محصولات'));
    expect(buttons(out[0])).toEqual([`cat:${tea.categoryId}`]);
    out = await send(press(CUSTOMER, `cat:${tea.categoryId}`));
    expect(buttons(out.find((c) => c.method === 'editMessageText'))).toContain(`p:${tea.id}`);
    out = await send(press(CUSTOMER, `p:${tea.id}`));
    expect(texts(out).some((t) => t.includes('۲۶۰ افغانۍ'))).toBe(true);

    // add two to the cart
    await send(press(CUSTOMER, `q:${tea.id}:1`));
    out = await send(press(CUSTOMER, `q:${tea.id}:1`));
    expect(texts(out).some((t) => t.includes('په ټوکرۍ کې: ۲'))).toBe(true);

    // cart
    out = await send(text(CUSTOMER, '🛒 د پېرود ټوکرۍ'));
    expect(texts(out)[0]).toContain('ټولټال: ۵۲۰ افغانۍ');

    // checkout
    out = await send(press(CUSTOMER, 'co'));
    expect(texts(out)).toContain('مهرباني وکړئ خپل نوم ولیکئ:');
    out = await send(text(CUSTOMER, 'احمد'));
    expect(texts(out)[0]).toContain('شمېره');
    out = await send(contact(CUSTOMER, '+93799123456'));
    expect(buttons(out.at(-1))).toEqual(['ful:delivery', 'ful:pickup']);
    await send(press(CUSTOMER, 'ful:delivery'));
    out = await send(text(CUSTOMER, 'کارته ۴، کابل'));
    expect(buttons(out[0])).toEqual(['skip']);
    out = await send(press(CUSTOMER, 'skip'));
    const summary = texts(out).find((t) => t.includes('ټولټال')) ?? '';
    expect(summary).toContain('د رسولو لګښت: ۵۰ افغانۍ');
    expect(summary).toContain('ټولټال: ۵۷۰ افغانۍ');
    expect(summary).toContain('+93799123456');

    // confirm → customer gets number, admin gets a Dari card with accept/reject
    out = await send(press(CUSTOMER, 'co:ok'));
    expect(texts(out).some((t) => t.includes('#۱۰۰۱'))).toBe(true);
    const adminMsg = out.find((c) => c.method === 'sendMessage' && c.payload.chat_id === ADMIN);
    expect(String(adminMsg?.payload.text)).toContain('سفارش جدید #۱۰۰۱');
    expect(buttons(adminMsg)).toEqual(['a:os:1:accepted', 'a:os:1:cancelled']);

    // owner accepts → customer notified in Pashto
    out = await send(press(ADMIN, 'a:os:1:accepted'));
    const note = out.find((c) => c.method === 'sendMessage' && c.payload.chat_id === String(CUSTOMER));
    expect(String(note?.payload.text)).toBe('د #۱۰۰۱ فرمایش حالت بدل شو: 👍 ومنل شو');
    expect(buttons(out.find((c) => c.method === 'editMessageText'))).toEqual([
      'a:os:1:sending',
      'a:os:1:cancelled',
    ]);

    // invalid jump is refused
    out = await send(press(ADMIN, 'a:os:1:accepted'));
    expect(String(out.find((c) => c.method === 'answerCallbackQuery')?.payload.text)).toContain(
      'این تغییر وضعیت ممکن نیست',
    );
    expect(shop.getOrder(1)?.status).toBe('accepted');

    // my orders
    out = await send(text(CUSTOMER, '📦 زما فرمایشونه'));
    expect(texts(out)[0]).toContain('👍 ومنل شو');
  });

  it('silently ignores admin commands and buttons from non-admins', async () => {
    shop.addProduct({ categoryName: 'x', name: 'y', price: 10 });
    expect(await send(text(CUSTOMER, '/admin'))).toEqual([]);
    expect(await send(text(CUSTOMER, '/report'))).toEqual([]);
    const out = await send(press(CUSTOMER, 'a:del'));
    expect(out.map((c) => c.method)).toEqual(['answerCallbackQuery']);
    expect(out[0]?.payload.text).toBeUndefined();
  });

  it('lets the owner add a product through the guided wizard and see the report', async () => {
    let out = await send(text(ADMIN, '/admin'));
    expect(buttons(out[0])).toContain('a:add');
    await send(press(ADMIN, 'a:add'));
    await send(text(ADMIN, 'لبنیات'));
    await send(text(ADMIN, 'ماست'));
    out = await send(text(ADMIN, 'قیمت'));
    expect(texts(out)[0]).toContain('قیمت درست نیست');
    await send(text(ADMIN, '۱۲۰'));
    await send(press(ADMIN, 'a:skip'));
    out = await send(press(ADMIN, 'a:skip'));
    expect(texts(out).some((t) => t.includes('ماست'))).toBe(true);
    expect(shop.listProducts()).toMatchObject([{ name: 'ماست', price: 120, available: true }]);

    out = await send(text(ADMIN, '/report'));
    expect(texts(out)[0]).toContain('تعداد سفارش‌ها: ۰');
  });
});
