import 'dotenv/config';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { TelegramChannel } from './channels/telegram/index.js';
import { ConfigError, loadConfig } from './config.js';
import { parseCatalog } from './core/catalog-import.js';
import { NotificationHub } from './core/channel.js';
import { ShopService } from './core/shop.js';
import { readCatalogFromDataDir } from './storage/catalog-file.js';
import { SqliteRepository } from './storage/sqlite.js';

async function main(): Promise<void> {
  const config = loadConfig();
  mkdirSync(config.dataDir, { recursive: true });
  const repo = new SqliteRepository(path.join(config.dataDir, 'sefarish-yar.db'));
  const shop = new ShopService(repo, { deliveryFee: config.deliveryFee });
  const hub = new NotificationHub();

  // First run: load DATA_DIR/catalog.json|csv if the catalog is still empty.
  if (repo.countProducts() === 0) {
    const found = readCatalogFromDataDir(config.dataDir);
    if (found) {
      const parsed = parseCatalog(found.file, found.text);
      const summary = shop.importCatalog(parsed.rows);
      console.log(`Imported ${summary.created} products from ${found.file}`);
      for (const err of parsed.errors) console.warn(`  skipped ${err}`);
    }
  }

  const telegram = new TelegramChannel(
    { shop, hub, settings: config },
    { webhookUrl: config.webhookUrl, webhookSecret: config.webhookSecret, port: config.port },
  );

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down`);
    await telegram.stop();
    repo.close();
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  await telegram.start();
}

main().catch((err: unknown) => {
  console.error(err instanceof ConfigError ? `Config error: ${err.message}` : err);
  process.exit(1);
});
