import { describe, expect, it } from 'vitest';
import {
  AFGHAN_MONTHS,
  formatDate,
  formatDateTime,
  formatNumber,
  formatOrderNumber,
  formatPrice,
  kabulDayRange,
  toAsciiDigits,
  toPersianDigits,
  toSolar,
} from '../src/core/format.js';

describe('digits', () => {
  it('converts ASCII digits to Persian digits', () => {
    expect(toPersianDigits('0123456789')).toBe('۰۱۲۳۴۵۶۷۸۹');
    expect(toPersianDigits(1405)).toBe('۱۴۰۵');
  });

  it('converts Persian and Arabic-Indic digits back to ASCII', () => {
    expect(toAsciiDigits('۰۷۹۹ ۱۲۳ ٤٥٦')).toBe('0799 123 456');
  });

  it('formats numbers with Persian digits and the Arabic thousands separator', () => {
    expect(formatNumber(0)).toBe('۰');
    expect(formatNumber(950)).toBe('۹۵۰');
    expect(formatNumber(1250)).toBe('۱٬۲۵۰');
    expect(formatNumber(1234567)).toBe('۱٬۲۳۴٬۵۶۷');
    expect(formatNumber(-4500)).toBe('-۴٬۵۰۰');
  });

  it('formats prices in AFN per language', () => {
    expect(formatPrice(12500, 'fa')).toBe('۱۲٬۵۰۰ افغانی');
    expect(formatPrice(12500, 'ps')).toBe('۱۲٬۵۰۰ افغانۍ');
  });

  it('formats order numbers', () => {
    expect(formatOrderNumber(1001)).toBe('#۱۰۰۱');
  });
});

describe('Afghan solar dates in Asia/Kabul', () => {
  it('has the twelve Afghan month names', () => {
    expect(AFGHAN_MONTHS).toEqual([
      'حمل',
      'ثور',
      'جوزا',
      'سرطان',
      'اسد',
      'سنبله',
      'میزان',
      'عقرب',
      'قوس',
      'جدی',
      'دلو',
      'حوت',
    ]);
  });

  it('starts the year (1 Hamal) at Nowruz', () => {
    expect(formatDate(new Date('2026-03-21T08:00:00Z'))).toBe('۱ حمل ۱۴۰۵');
    expect(formatDate(new Date('2025-03-21T08:00:00Z'))).toBe('۱ حمل ۱۴۰۴');
  });

  it('uses Kabul time (UTC+4:30) for the day boundary', () => {
    // 19:45 UTC on 20 March 2026 is already 00:15 on 21 March in Kabul.
    expect(toSolar(new Date('2026-03-20T19:45:00Z'))).toMatchObject({
      year: 1405,
      month: 1,
      day: 1,
      hour: 0,
      minute: 15,
    });
    // 19:15 UTC is still 23:45 on the last day of 1404 (Hoot 29).
    expect(toSolar(new Date('2026-03-20T19:15:00Z'))).toMatchObject({ year: 1404, month: 12, day: 29 });
  });

  it('handles leap-year Hoot 30 and mid-year dates', () => {
    expect(formatDate(new Date('2025-03-20T06:00:00Z'))).toBe('۳۰ حوت ۱۴۰۳');
    expect(formatDate(new Date('2026-12-18T10:00:00Z'))).toBe('۲۷ قوس ۱۴۰۵');
  });

  it('formats date and time together', () => {
    expect(formatDateTime(new Date('2026-12-18T18:52:00Z'))).toBe('۲۷ قوس ۱۴۰۵، ۲۳:۲۲');
  });

  it('computes the Kabul calendar day range in UTC', () => {
    const { start, end } = kabulDayRange(new Date('2026-12-18T21:00:00Z')); // 01:30 on 19 Dec in Kabul
    expect(start.toISOString()).toBe('2026-12-18T19:30:00.000Z');
    expect(end.toISOString()).toBe('2026-12-19T19:30:00.000Z');
  });
});
