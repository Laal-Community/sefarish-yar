import { describe, expect, it } from 'vitest';
import { placeholders, strings, t } from '../src/core/i18n/index.js';

describe('i18n completeness', () => {
  const entries = Object.entries(strings) as [string, { fa: string; ps: string }][];

  it('has a non-empty Dari and Pashto string for every key', () => {
    const missing = entries.filter(([, v]) => !v.fa?.trim() || !v.ps?.trim()).map(([k]) => k);
    expect(missing).toEqual([]);
  });

  it('uses the same placeholders in both languages', () => {
    const mismatched = entries
      .filter(([, v]) => placeholders(v.fa).join() !== placeholders(v.ps).join())
      .map(([k]) => k);
    expect(mismatched).toEqual([]);
  });

  it('has no stray ASCII digits in Dari/Pashto prose', () => {
    const offenders = entries
      .filter(([k]) => k !== 'admin.import.help')
      .filter(
        ([, v]) => /[0-9]/.test(v.fa.replace(/\{\w+\}/g, '')) || /[0-9]/.test(v.ps.replace(/\{\w+\}/g, '')),
      )
      .map(([k]) => k);
    expect(offenders).toEqual([]);
  });

  it('fills placeholders and renders numbers with Persian digits', () => {
    expect(t('fa', 'catalog.inCart', { qty: 1200 })).toBe('در سبد: ۱٬۲۰۰');
    expect(t('ps', 'catalog.inCart', { qty: 3 })).toBe('په ټوکرۍ کې: ۳');
  });
});
