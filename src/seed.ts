/**
 * Load the SAMPLE catalog (seed/sample-catalog.json, made-up prices) into the database.
 * Usage: npm run seed            (development, via tsx)
 *        node dist/seed.js       (production build / Docker)
 */
import 'dotenv/config';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCatalog } from './core/catalog-import.js';
import { ShopService } from './core/shop.js';
import { SqliteRepository } from './storage/sqlite.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] ?? path.resolve(here, '..', 'seed', 'sample-catalog.json');
const dataDir = path.resolve(process.env.DATA_DIR?.trim() || './data');
mkdirSync(dataDir, { recursive: true });

const repo = new SqliteRepository(path.join(dataDir, 'sefarish-yar.db'));
const parsed = parseCatalog(file, readFileSync(file, 'utf8'));
const summary = new ShopService(repo).importCatalog(parsed.rows);
repo.close();
console.log(
  `Seeded from ${file}: ${summary.created} created, ${summary.updated} updated, ${summary.categories} new categories`,
);
for (const err of parsed.errors) console.warn(`  skipped ${err}`);
