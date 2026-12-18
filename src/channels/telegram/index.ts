import { createServer, type Server } from 'node:http';
import { webhookCallback, type Bot } from 'grammy';
import type { ChannelAdapter } from '../../core/channel.js';
import { t } from '../../core/i18n/index.js';
import { LANGS, type Customer } from '../../core/types.js';

const COMMANDS = ['start', 'language', 'cart', 'orders', 'cancel'] as const;
import { createBot, type CreateBotOptions } from './bot.js';
import type { BotContext, Deps } from './context.js';

export interface TelegramRunOptions {
  /** Public HTTPS URL Telegram should POST updates to; empty = long polling. */
  webhookUrl?: string;
  webhookSecret?: string;
  port?: number;
}

/** Telegram implementation of the ChannelAdapter port. */
export class TelegramChannel implements ChannelAdapter {
  readonly id = 'telegram' as const;
  readonly bot: Bot<BotContext>;
  private server?: Server;

  constructor(
    deps: Deps,
    private readonly run: TelegramRunOptions = {},
    botOptions: CreateBotOptions = {},
  ) {
    const token = deps.settings.botToken;
    this.bot = createBot(
      {
        ...deps,
        downloadFile:
          deps.downloadFile ??
          (async (fileId: string) => {
            const file = await this.bot.api.getFile(fileId);
            if (!file.file_path) throw new Error('file has no path');
            const res = await fetch(`https://api.telegram.org/file/bot${token}/${file.file_path}`);
            if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
            return await res.text();
          }),
      },
      botOptions,
    );
    deps.hub.register('telegram', (customer, text) => this.sendToCustomer(customer, text));
  }

  async sendToCustomer(customer: Customer, text: string): Promise<void> {
    await this.bot.api.sendMessage(customer.externalId, text, { parse_mode: 'HTML' });
  }

  async start(): Promise<void> {
    await this.bot.init();
    for (const lang of LANGS) {
      await this.bot.api.setMyCommands(
        COMMANDS.map((command) => ({ command, description: t(lang, `cmd.${command}`) })),
        lang === 'fa' ? {} : { language_code: lang },
      );
    }
    const { webhookUrl, webhookSecret, port = 8080 } = this.run;
    if (webhookUrl) {
      const handle = webhookCallback(this.bot, 'http', { secretToken: webhookSecret || undefined });
      this.server = createServer((req, res) => {
        if (req.method === 'POST') {
          void handle(req, res);
          return;
        }
        res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
      });
      await new Promise<void>((resolve) => this.server?.listen(port, resolve));
      await this.bot.api.setWebhook(webhookUrl, {
        secret_token: webhookSecret || undefined,
        allowed_updates: ['message', 'callback_query'],
      });
      console.log(`Telegram webhook listening on :${port} → ${webhookUrl}`);
      return;
    }
    await this.bot.api.deleteWebhook();
    console.log(`Telegram long polling as @${this.bot.botInfo.username}`);
    void this.bot.start({ allowed_updates: ['message', 'callback_query'] });
  }

  async stop(): Promise<void> {
    if (this.server) await new Promise<void>((resolve) => this.server?.close(() => resolve()));
    if (this.bot.isRunning()) await this.bot.stop();
  }
}

export { createBot } from './bot.js';
export type { BotContext, Deps, TelegramSettings } from './context.js';
