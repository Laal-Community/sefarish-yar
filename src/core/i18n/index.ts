import { formatNumber } from '../format.js';
import type { Lang } from '../types.js';
import { strings, type StringKey } from './strings.js';

export { strings, type StringKey } from './strings.js';

export type Params = Record<string, string | number>;

/**
 * Translate `key` into `lang`, filling {placeholders}.
 * Numbers are rendered with Persian digits and thousands separators.
 */
export function t(lang: Lang, key: StringKey, params: Params = {}): string {
  const template: string = strings[key][lang];
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return typeof value === 'number' ? formatNumber(value) : value;
  });
}

/** Every translation of a key, e.g. to match a reply-keyboard label in any language. */
export function allTranslations(key: StringKey): string[] {
  return [...new Set(Object.values(strings[key]) as string[])];
}

/** Placeholder names used in a template, sorted. */
export function placeholders(template: string): string[] {
  return [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
}
