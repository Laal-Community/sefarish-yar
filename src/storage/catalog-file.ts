import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Read DATA_DIR/catalog.json or DATA_DIR/catalog.csv (JSON wins), if present. */
export function readCatalogFromDataDir(dataDir: string): { file: string; text: string } | undefined {
  for (const name of ['catalog.json', 'catalog.csv']) {
    const file = path.join(dataDir, name);
    if (existsSync(file)) return { file, text: readFileSync(file, 'utf8') };
  }
  return undefined;
}
