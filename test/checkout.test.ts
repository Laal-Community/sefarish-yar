import { describe, expect, it } from 'vitest';
import {
  applyCheckoutInput,
  isCheckoutComplete,
  normalizePhone,
  startCheckout,
} from '../src/core/checkout.js';

describe('normalizePhone', () => {
  it('normalises Afghan mobile numbers in any digit system', () => {
    expect(normalizePhone('0799123456')).toBe('+93799123456');
    expect(normalizePhone('۰۷۹۹ ۱۲۳ ۴۵۶')).toBe('+93799123456');
    expect(normalizePhone('+93 799 123 456')).toBe('+93799123456');
    expect(normalizePhone('0093799123456')).toBe('+93799123456');
    expect(normalizePhone('93799123456')).toBe('+93799123456');
  });

  it('accepts international numbers and rejects junk', () => {
    expect(normalizePhone('+98 912 345 6789')).toBe('+989123456789');
    expect(normalizePhone('12345')).toBeUndefined();
    expect(normalizePhone('hello')).toBeUndefined();
  });
});

describe('checkout state machine', () => {
  it('walks a delivery checkout', () => {
    let s = startCheckout();
    const step = (input: Parameters<typeof applyCheckoutInput>[1]) => {
      const r = applyCheckoutInput(s, input);
      if (!r.ok) throw new Error(r.error);
      s = r.state;
      return s.step;
    };
    expect(step({ kind: 'text', text: '  احمد  ' })).toBe('phone');
    expect(step({ kind: 'contact', phone: '+93799123456' })).toBe('fulfillment');
    expect(step({ kind: 'fulfillment', value: 'delivery' })).toBe('address');
    expect(step({ kind: 'text', text: 'کارته ۴، سرک دوم' })).toBe('note');
    expect(step({ kind: 'skip' })).toBe('confirm');
    expect(s.draft).toEqual({
      name: 'احمد',
      phone: '+93799123456',
      fulfillment: 'delivery',
      address: 'کارته ۴، سرک دوم',
      note: '',
    });
    expect(isCheckoutComplete(s.draft)).toBe(true);
  });

  it('skips the address for pickup', () => {
    const s = { step: 'fulfillment' as const, draft: { name: 'x y', phone: '+93799123456' } };
    const r = applyCheckoutInput(s, { kind: 'fulfillment', value: 'pickup' });
    expect(r.ok && r.state.step).toBe('note');
  });

  it('rejects invalid input without advancing', () => {
    expect(applyCheckoutInput(startCheckout(), { kind: 'text', text: 'a' })).toEqual({
      ok: false,
      error: 'invalidName',
    });
    const phone = { step: 'phone' as const, draft: { name: 'احمد' } };
    expect(applyCheckoutInput(phone, { kind: 'text', text: '123' })).toEqual({
      ok: false,
      error: 'invalidPhone',
    });
    expect(isCheckoutComplete({ name: 'a', phone: '+93799123456', fulfillment: 'delivery' })).toBe(false);
  });
});
