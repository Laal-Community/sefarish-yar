import { toAsciiDigits } from './format.js';
import type { Fulfillment } from './types.js';

/**
 * Channel-agnostic checkout state machine.
 * name → phone → fulfillment → (address if delivery) → note → confirm
 */
export type CheckoutStep = 'name' | 'phone' | 'fulfillment' | 'address' | 'note' | 'confirm';

export interface CheckoutDraft {
  name?: string;
  phone?: string;
  fulfillment?: Fulfillment;
  address?: string;
  note?: string;
}

export interface CheckoutState {
  step: CheckoutStep;
  draft: CheckoutDraft;
}

export type CheckoutInput =
  | { kind: 'text'; text: string }
  | { kind: 'contact'; phone: string }
  | { kind: 'fulfillment'; value: Fulfillment }
  | { kind: 'skip' };

export type CheckoutError = 'invalidName' | 'invalidPhone' | 'invalidText' | 'unexpected';

export type CheckoutResult = { ok: true; state: CheckoutState } | { ok: false; error: CheckoutError };

export function startCheckout(prefill: CheckoutDraft = {}): CheckoutState {
  return { step: 'name', draft: { ...prefill } };
}

const MAX_TEXT = 300;

function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
}

/**
 * Normalise an Afghan (or international) phone number.
 * Accepts Persian digits, spaces, dashes; returns "+93XXXXXXXXX" for Afghan mobiles,
 * "+<digits>" for other international numbers, or undefined when invalid.
 */
export function normalizePhone(raw: string): string | undefined {
  const ascii = toAsciiDigits(raw).replace(/[\s\-().]/g, '');
  let digits = ascii.startsWith('+') ? ascii.slice(1) : ascii;
  if (!/^\d+$/.test(digits)) return undefined;
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^07\d{8}$/.test(digits)) return `+93${digits.slice(1)}`;
  if (/^7\d{8}$/.test(digits)) return `+93${digits}`;
  if (/^937\d{8}$/.test(digits)) return `+${digits}`;
  if (/^93\d{9}$/.test(digits)) return `+${digits}`;
  if (!digits.startsWith('93') && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return undefined;
}

export function applyCheckoutInput(state: CheckoutState, input: CheckoutInput): CheckoutResult {
  const draft = { ...state.draft };
  switch (state.step) {
    case 'name': {
      if (input.kind !== 'text') return { ok: false, error: 'invalidName' };
      const name = cleanText(input.text);
      if (name.length < 2 || name.startsWith('/')) return { ok: false, error: 'invalidName' };
      draft.name = name;
      return { ok: true, state: { step: 'phone', draft } };
    }
    case 'phone': {
      const raw =
        input.kind === 'contact' ? input.phone
        : input.kind === 'text' ? input.text
        : '';
      const phone = normalizePhone(raw);
      if (!phone) return { ok: false, error: 'invalidPhone' };
      draft.phone = phone;
      return { ok: true, state: { step: 'fulfillment', draft } };
    }
    case 'fulfillment': {
      if (input.kind !== 'fulfillment') return { ok: false, error: 'unexpected' };
      draft.fulfillment = input.value;
      if (input.value === 'pickup') delete draft.address;
      return { ok: true, state: { step: input.value === 'delivery' ? 'address' : 'note', draft } };
    }
    case 'address': {
      if (input.kind !== 'text') return { ok: false, error: 'invalidText' };
      const address = cleanText(input.text);
      if (address.length < 3 || address.startsWith('/')) return { ok: false, error: 'invalidText' };
      draft.address = address;
      return { ok: true, state: { step: 'note', draft } };
    }
    case 'note': {
      if (input.kind === 'skip') {
        draft.note = '';
      } else if (input.kind === 'text' && !input.text.trim().startsWith('/')) {
        draft.note = cleanText(input.text);
      } else {
        return { ok: false, error: 'invalidText' };
      }
      return { ok: true, state: { step: 'confirm', draft } };
    }
    case 'confirm':
      return { ok: false, error: 'unexpected' };
  }
}

export function isCheckoutComplete(
  draft: CheckoutDraft,
): draft is Required<Pick<CheckoutDraft, 'name' | 'phone' | 'fulfillment'>> & CheckoutDraft {
  return Boolean(
    draft.name && draft.phone && draft.fulfillment && (draft.fulfillment === 'pickup' || draft.address),
  );
}
