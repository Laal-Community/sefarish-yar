import path from 'node:path';
import { isLang, type Lang } from './core/types.js';
import { toAsciiDigits } from './core/format.js';

export interface Config {
  botToken: string;
  adminIds: number[];
  shopName: string;
  defaultLang: Lang;
  dataDir: string;
  /** Optional contact details shown under "contact the shop". */
  shopPhone: string;
  shopAddress: string;
  shopHours: string;
  /** Flat delivery fee in AFN (0 = free delivery). */
  deliveryFee: number;
  /** When set, run in webhook mode on PORT instead of long polling. */
  webhookUrl: string;
  webhookSecret: string;
  port: number;
}

export class ConfigError extends Error {}

export function parseAdminIds(raw: string | undefined): number[] {
  return (raw ?? '')
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const n = Number(s);
      if (!Number.isSafeInteger(n)) throw new ConfigError(`ADMIN_IDS: "${s}" is not a Telegram user id`);
      return n;
    });
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const botToken = env.BOT_TOKEN?.trim() ?? '';
  if (!botToken) throw new ConfigError('BOT_TOKEN is required (get one from @BotFather)');
  const adminIds = parseAdminIds(env.ADMIN_IDS);
  if (adminIds.length === 0) throw new ConfigError('ADMIN_IDS must list at least one Telegram user id');
  const defaultLang = env.DEFAULT_LANG?.trim() || 'fa';
  if (!isLang(defaultLang)) throw new ConfigError('DEFAULT_LANG must be "fa" or "ps"');
  const deliveryFee = Number(toAsciiDigits(env.DELIVERY_FEE?.trim() || '0'));
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0)
    throw new ConfigError('DELIVERY_FEE must be a number ≥ 0');
  const port = Number(env.PORT?.trim() || '8080');
  return {
    botToken,
    adminIds,
    shopName: env.SHOP_NAME?.trim() || 'سفارش‌یار',
    defaultLang,
    dataDir: path.resolve(env.DATA_DIR?.trim() || './data'),
    shopPhone: env.SHOP_PHONE?.trim() ?? '',
    shopAddress: env.SHOP_ADDRESS?.trim() ?? '',
    shopHours: env.SHOP_HOURS?.trim() ?? '',
    deliveryFee: Math.round(deliveryFee),
    webhookUrl: env.WEBHOOK_URL?.trim() ?? '',
    webhookSecret: env.WEBHOOK_SECRET?.trim() ?? '',
    port: Number.isInteger(port) && port > 0 ? port : 8080,
  };
}
