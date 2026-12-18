import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CatalogFormatError,
  parseCatalog,
  parseCatalogCsv,
  parseCatalogJson,
  parseCsvRecords,
  parsePrice,
} from '../src/core/catalog-import.js';

describe('catalog import', () => {
  it('parses prices with Persian digits, separators and currency', () => {
    expect(parsePrice('۱٬۲۵۰')).toBe(1250);
    expect(parsePrice('1,250 AFN')).toBe(1250);
    expect(parsePrice(99.6)).toBe(100);
    expect(parsePrice('0')).toBeUndefined();
    expect(parsePrice('abc')).toBeUndefined();
  });

  it('parses quoted CSV fields', () => {
    expect(parseCsvRecords('a,b\r\n"x, y","say ""hi"""\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
    ]);
  });

  it('parses CSV rows and reports bad rows', () => {
    const r = parseCatalogCsv(
      'category,name,price,available\nچای,چای سبز,۲۶۰,\nچای,بد,قیمت,\n,بی‌دسته,10,no',
    );
    expect(r.rows).toEqual([
      { category: 'چای', name: 'چای سبز', price: 260, description: '', photo: '', available: true },
    ]);
    expect(r.errors).toEqual(['row 2: invalid price', 'row 3: missing category']);
  });

  it('requires category, name and price columns', () => {
    expect(() => parseCatalogCsv('name,price\nx,1')).toThrow(CatalogFormatError);
  });

  it('parses JSON arrays and {products: [...]}', () => {
    expect(
      parseCatalogJson('[{"category":"a","name":"b","price":5,"available":false}]').rows[0]?.available,
    ).toBe(false);
    expect(() => parseCatalogJson('{"x":1}')).toThrow(CatalogFormatError);
    expect(() => parseCatalog('x.xlsx', '')).toThrow(CatalogFormatError);
  });

  it('parses the bundled sample catalogs', () => {
    const json = parseCatalog('sample.json', readFileSync('seed/sample-catalog.json', 'utf8'));
    expect(json.errors).toEqual([]);
    expect(json.rows.length).toBeGreaterThanOrEqual(10);
    const csv = parseCatalog('sample.csv', readFileSync('seed/sample-catalog.csv', 'utf8'));
    expect(csv.errors).toEqual([]);
    expect(csv.rows.find((r) => r.name.startsWith('چای'))?.price).toBe(260);
  });
});
