import { strings } from './i18n/strings.js';
import type { Lang } from './types.js';

/** Timezone used for every user-facing date and for "today" boundaries. */
export const SHOP_TIMEZONE = 'Asia/Kabul';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
/** Arabic thousands separator (U+066C), the standard grouping mark in Dari/Pashto text. */
export const THOUSANDS_SEPARATOR = '٬';

/** Afghan solar month names (Hamal … Hoot), index 0 = month 1. */
export const AFGHAN_MONTHS = [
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
] as const;

/** Replace ASCII digits with Persian (Eastern Arabic-Indic) digits. */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

/** Replace Persian and Arabic-Indic digits with ASCII digits (for parsing user input). */
export function toAsciiDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (d) => {
    const p = PERSIAN_DIGITS.indexOf(d);
    return String(p >= 0 ? p : ARABIC_INDIC_DIGITS.indexOf(d));
  });
}

/** 12500 → "۱۲٬۵۰۰" (integers; negative numbers keep a leading minus). */
export function formatNumber(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const grouped = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR);
  return sign + toPersianDigits(grouped);
}

/** 12500 → "۱۲٬۵۰۰ افغانی" (Dari) / "۱۲٬۵۰۰ افغانۍ" (Pashto). */
export function formatPrice(amount: number, lang: Lang): string {
  return `${formatNumber(amount)} ${strings.currency[lang]}`;
}

/** Short order number shown to users, e.g. 1001 → "#۱۰۰۱". */
export function formatOrderNumber(n: number): string {
  return `#${toPersianDigits(n)}`;
}

export interface SolarDate {
  year: number;
  month: number; // 1..12
  day: number;
  hour: number;
  minute: number;
}

const solarFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
  timeZone: SHOP_TIMEZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Convert an instant to the Afghan solar Hijri calendar in Asia/Kabul.
 * Afghanistan's solar calendar shares its arithmetic with the Persian calendar in ICU
 * (Node ships full ICU), only the month names differ.
 */
export function toSolar(date: Date): SolarDate {
  const parts: Record<string, string> = {};
  for (const p of solarFormatter.formatToParts(date)) parts[p.type] = p.value;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
  };
}

/** "۲۷ قوس ۱۴۰۵" */
export function formatDate(date: Date): string {
  const s = toSolar(date);
  return `${toPersianDigits(s.day)} ${AFGHAN_MONTHS[s.month - 1]} ${toPersianDigits(s.year)}`;
}

/** "۲۳:۰۵" in Kabul time. */
export function formatTime(date: Date): string {
  const s = toSolar(date);
  const pad = (n: number) => String(n).padStart(2, '0');
  return toPersianDigits(`${pad(s.hour)}:${pad(s.minute)}`);
}

/** "۲۷ قوس ۱۴۰۵، ۲۳:۰۵" */
export function formatDateTime(date: Date): string {
  return `${formatDate(date)}، ${formatTime(date)}`;
}

const gregorianKabul = new Intl.DateTimeFormat('en-CA', {
  timeZone: SHOP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Offset of Asia/Kabul from UTC in minutes at the given instant (always +270 today, but computed). */
function kabulOffsetMinutes(date: Date): number {
  const parts: Record<string, string> = {};
  for (const p of gregorianKabul.formatToParts(date)) parts[p.type] = p.value;
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

/** UTC instants [start, end) of the Kabul calendar day containing `now`. */
export function kabulDayRange(now: Date): { start: Date; end: Date } {
  const offset = kabulOffsetMinutes(now);
  const local = new Date(now.getTime() + offset * 60000);
  const startLocalMs = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const start = new Date(startLocalMs - offset * 60000);
  const end = new Date(start.getTime() + 24 * 60 * 60000);
  return { start, end };
}
