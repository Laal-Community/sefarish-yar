import type { Context } from 'grammy';
import type { CheckoutState } from '../../core/checkout.js';
import type { NotificationHub } from '../../core/channel.js';
import type { Params, StringKey } from '../../core/i18n/index.js';
import type { ShopService } from '../../core/shop.js';
import type { Customer, Lang } from '../../core/types.js';

export interface TelegramSettings {
  botToken: string;
  adminIds: number[];
  shopName: string;
  defaultLang: Lang;
  dataDir: string;
  shopPhone: string;
  shopAddress: string;
  shopHours: string;
}

export interface Deps {
  shop: ShopService;
  hub: NotificationHub;
  settings: TelegramSettings;
  /** Downloads a Telegram file by file_id; injectable for tests. */
  downloadFile?: (fileId: string) => Promise<string>;
}

export type AddProductStep = 'category' | 'name' | 'price' | 'description' | 'photo';

/** Per-user conversation state, persisted in the repository so restarts don't lose it. */
export type ChatState =
  | ({ kind: 'checkout' } & CheckoutState)
  | {
      kind: 'addProduct';
      step: AddProductStep;
      draft: { category?: string; name?: string; price?: number; description?: string };
    }
  | { kind: 'editPrice'; productId: number };

export interface ShopFlavor {
  customer: Customer;
  lang: Lang;
  isAdmin: boolean;
  shopName: string;
  t: (key: StringKey, params?: Params) => string;
  getState: () => ChatState | undefined;
  setState: (state: ChatState | undefined) => void;
}

export type BotContext = Context & ShopFlavor;
