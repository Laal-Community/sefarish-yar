import { toAsciiDigits } from './format.js';

/**
 * Catalog import format (JSON or CSV), one row per product.
 *
 * JSON: either an array of rows, or { "products": [rows] }.
 *   { "category": "برنج و حبوبات", "name": "برنج سیلا ۵ کیلو", "price": 950,
 *     "description": "...", "photo": "https://...", "available": true }
 *
 * CSV: header row required; columns category,name,price[,description,photo,available].
 *   Fields may be quoted with "..." (double "" to escape a quote). UTF-8.
 */
export interface CatalogRow {
  category: string;
  name: string;
  price: number;
  description: string;
  photo: string;
  available: boolean;
}

export interface ParseResult {
  rows: CatalogRow[];
  /** Human-readable problems, e.g. "row 3: invalid price". Rows with problems are skipped. */
  errors: string[];
}

export class CatalogFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogFormatError';
  }
}

export function parsePrice(raw: unknown): number | undefined {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : undefined;
  if (typeof raw !== 'string') return undefined;
  const cleaned = toAsciiDigits(raw)
    .replace(/[,٬\s]/g, '')
    .replace(/afn|افغانی|افغانۍ/gi, '');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return undefined;
  const n = Math.round(Number(cleaned));
  return n > 0 ? n : undefined;
}

function parseBool(raw: unknown): boolean {
  if (raw === undefined || raw === null || raw === '') return true;
  if (typeof raw === 'boolean') return raw;
  const s = String(raw).trim().toLowerCase();
  return !['false', '0', 'no', 'n', 'نه', 'ناموجود', 'خیر'].includes(s);
}

function str(raw: unknown): string {
  return raw === undefined || raw === null ? '' : String(raw).trim();
}

function normaliseRow(raw: Record<string, unknown>, index: number, errors: string[]): CatalogRow | undefined {
  const category = str(raw.category);
  const name = str(raw.name);
  const price = parsePrice(raw.price);
  const where = `row ${index + 1}`;
  if (!category) errors.push(`${where}: missing category`);
  if (!name) errors.push(`${where}: missing name`);
  if (price === undefined) errors.push(`${where}: invalid price`);
  if (!category || !name || price === undefined) return undefined;
  return {
    category,
    name,
    price,
    description: str(raw.description),
    photo: str(raw.photo),
    available: parseBool(raw.available),
  };
}

export function parseCatalogJson(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new CatalogFormatError(`invalid JSON: ${(e as Error).message}`);
  }
  const list =
    Array.isArray(data) ? data
    : data && typeof data === 'object' && Array.isArray((data as { products?: unknown }).products) ?
      (data as { products: unknown[] }).products
    : undefined;
  if (!list) throw new CatalogFormatError('expected an array or an object with "products"');
  const errors: string[] = [];
  const rows: CatalogRow[] = [];
  list.forEach((item, i) => {
    if (!item || typeof item !== 'object') {
      errors.push(`row ${i + 1}: not an object`);
      return;
    }
    const row = normaliseRow(item as Record<string, unknown>, i, errors);
    if (row) rows.push(row);
  });
  return { rows, errors };
}

/** Minimal RFC-4180 style CSV parser (quotes, escaped quotes, CRLF, newlines in quotes). */
export function parseCsvRecords(text: string): string[][] {
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
      continue;
    }
    if (c === '"') inQuotes = true;
    else if (c === ',') {
      record.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else field += c;
  }
  if (inQuotes) throw new CatalogFormatError('unterminated quoted field');
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records.filter((r) => r.some((f) => f.trim() !== ''));
}

export function parseCatalogCsv(text: string): ParseResult {
  const records = parseCsvRecords(text);
  const header = records.shift()?.map((h) => h.trim().toLowerCase());
  if (!header) throw new CatalogFormatError('empty file');
  for (const required of ['category', 'name', 'price']) {
    if (!header.includes(required)) throw new CatalogFormatError(`missing column "${required}"`);
  }
  const errors: string[] = [];
  const rows: CatalogRow[] = [];
  records.forEach((rec, i) => {
    const obj: Record<string, unknown> = {};
    header.forEach((h, j) => (obj[h] = rec[j]));
    const row = normaliseRow(obj, i, errors);
    if (row) rows.push(row);
  });
  return { rows, errors };
}

export function parseCatalog(fileName: string, text: string): ParseResult {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json')) return parseCatalogJson(text);
  if (lower.endsWith('.csv')) return parseCatalogCsv(text);
  throw new CatalogFormatError('unsupported file type (use .json or .csv)');
}
