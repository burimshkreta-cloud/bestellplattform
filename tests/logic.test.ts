import { describe, it, expect } from 'vitest';
import { priceCart, CartError, unitPriceLabel, drinkInfo, type MenuItemFull } from '@/lib/pricing';
import { isOpenNow, slots, isValidSlot, windowsFor } from '@/lib/hours';
import { normalizePhone } from '@/lib/phone';
import { parseEuro, eur } from '@/lib/money';

const pizza: MenuItemFull = {
  id: 'p', number: '26', name: 'Margherita', description: null, price_cents: 950, is_available: true, station: 'pizza',
  category_id: 'c', category_name: 'Pizza', counts_toward_minimum: true, available_for: ['pickup', 'delivery', 'dine_in'],
  allergens: [], additives: [], image_url: null,
  deposit_cents: 0, deposit_type: null, content_amount: null, content_unit: null, is_popular: false,
  groups: [
    { id: 'g1', name: 'Extra Zutat', kind: 'multi', min_select: 0, max_select: null, free_selections: 0,
      options: [{ id: 'o1', name: 'Salami', price_cents: 50, is_default: false, is_available: true, sort: 0 }, { id: 'o2', name: 'Mais', price_cents: 50, is_default: false, is_available: true, sort: 1 }] },
    { id: 'g2', name: 'Ohne', kind: 'remove', min_select: 0, max_select: null, free_selections: 0,
      options: [{ id: 'o3', name: 'Zwiebeln', price_cents: 0, is_default: false, is_available: true, sort: 0 }] },
  ],
};
const doener: MenuItemFull = { ...pizza, id: 'd', number: '1', name: 'Drehspieß-Tasche', price_cents: 850, station: 'grill', category_name: 'Drehspieß',
  groups: [{ id: 'g3', name: 'Fleisch', kind: 'single', min_select: 1, max_select: 1, free_selections: 0,
    options: [{ id: 'k', name: 'Kalb', price_cents: 0, is_default: true, is_available: true, sort: 0 }, { id: 'h', name: 'Hähnchen', price_cents: 0, is_default: false, is_available: true, sort: 1 }] }] };
const party: MenuItemFull = { ...pizza, id: 'party', number: '84', name: 'Partyblech', price_cents: 4000,
  groups: [{ id: 'g4', name: '4 inklusive', kind: 'multi', min_select: 0, max_select: null, free_selections: 4,
    options: ['a', 'b', 'c', 'd', 'e'].map((n, i) => ({ id: n, name: n, price_cents: 50, is_default: false, is_available: true, sort: i })) }] };
const cola: MenuItemFull = { ...pizza, id: 'cola', number: '139', name: 'Cola', price_cents: 270, counts_toward_minimum: false, groups: [] };
const menu = new Map([pizza, doener, party, cola].map(i => [i.id, i]));

describe('pricing', () => {
  it('adds paid extras and ignores removals', () => {
    const t = priceCart(menu, [{ itemId: 'p', qty: 2, optionIds: ['o1', 'o3'] }], 'pickup');
    expect(t.lines[0].unit_price_cents).toBe(1000);
    expect(t.subtotal).toBe(2000);
  });
  it('requires single-choice groups', () => {
    expect(() => priceCart(menu, [{ itemId: 'd', qty: 1, optionIds: [] }], 'pickup')).toThrow(CartError);
    expect(() => priceCart(menu, [{ itemId: 'd', qty: 1, optionIds: ['k', 'h'] }], 'pickup')).toThrow(CartError);
  });
  it('makes the first N selections free', () => {
    expect(priceCart(menu, [{ itemId: 'party', qty: 1, optionIds: ['a', 'b', 'c', 'd', 'e'] }], 'pickup').total).toBe(4050);
  });
  it('excludes drinks from the minimum and adds delivery fee', () => {
    const t = priceCart(menu, [{ itemId: 'p', qty: 1, optionIds: [] }, { itemId: 'cola', qty: 2, optionIds: [] }], 'delivery', 200);
    expect(t.minimumBase).toBe(950);
    expect(t.total).toBe(950 + 540 + 200);
  });
  it('adds Pfand separately, outside the minimum', () => {
    const m2 = new Map(menu); m2.set('cola', { ...cola, deposit_cents: 25, deposit_type: 'einweg' });
    const t = priceCart(m2, [{ itemId: 'p', qty: 1, optionIds: [] }, { itemId: 'cola', qty: 2, optionIds: [] }], 'delivery', 200);
    expect(t.subtotal).toBe(950 + 540);
    expect(t.deposit).toBe(50);
    expect(t.minimumBase).toBe(950);
    expect(t.total).toBe(950 + 540 + 50 + 200);
  });
  it('labels unit price and deposit for drinks', () => {
    expect(unitPriceLabel(365, 0.33, 'l')).toBe('11,06 €/Liter');
    expect(drinkInfo({ price_cents: 365, content_amount: 0.33, content_unit: 'l', deposit_cents: 25, deposit_type: 'einweg' })).toBe('0,33 l · 11,06 €/Liter · zzgl. 0,25 € Pfand (Einweg)');
    expect(drinkInfo({ price_cents: 340, content_amount: 0.2, content_unit: 'l', deposit_cents: 0, deposit_type: 'mehrweg' })).toBe('0,2 l · 17,00 €/Liter · Mehrweg');
  });
  it('rejects unknown options and sold-out items', () => {
    expect(() => priceCart(menu, [{ itemId: 'p', qty: 1, optionIds: ['x'] }], 'pickup')).toThrow(CartError);
    const m2 = new Map(menu); m2.set('p', { ...pizza, is_available: false });
    expect(() => priceCart(m2, [{ itemId: 'p', qty: 1, optionIds: [] }], 'pickup')).toThrow(/ausverkauft/);
  });
});

const hours = [0, 1, 3, 4, 5, 6].flatMap(wd => [
  { kind: 'pickup', weekday: wd, opens: '11:30:00', closes: '22:00:00' },
  { kind: 'delivery', weekday: wd, opens: '12:00:00', closes: '21:30:00' },
]);
const tz = 'Europe/Berlin';
describe('hours', () => {
  it('is closed on Tuesday rest day', () => {
    expect(isOpenNow(new Date('2026-12-29T13:00:00+01:00'), tz, 'pickup', hours, [])).toBe(false); // Tue
    expect(isOpenNow(new Date('2026-12-28T13:00:00+01:00'), tz, 'pickup', hours, [])).toBe(true); // Mon
  });
  it('stops taking orders 10 minutes before closing', () => {
    expect(isOpenNow(new Date('2026-12-28T21:55:00+01:00'), tz, 'pickup', hours, [])).toBe(false);
    expect(isOpenNow(new Date('2026-12-28T21:15:00+01:00'), tz, 'delivery', hours, [])).toBe(true);
    expect(isOpenNow(new Date('2026-12-28T21:25:00+01:00'), tz, 'delivery', hours, [])).toBe(false);
  });
  it('respects closures and holiday overrides', () => {
    expect(windowsFor('2026-12-28', 'pickup', hours, [{ date: '2026-12-28', open_override: false }])).toEqual([]);
    expect(windowsFor('2026-12-29', 'pickup', hours, [{ date: '2026-12-29', open_override: true }]).length).toBe(1);
  });
  it('builds pre-order slots from the next open day', () => {
    const s = slots(new Date('2026-12-29T10:00:00+01:00'), tz, 'delivery', hours, [], 45);
    expect(new Date(s[0]).toISOString()).toBe('2026-12-30T11:00:00.000Z'); // Wed 12:00 Berlin
    expect(isValidSlot(s[3], new Date('2026-12-29T10:00:00+01:00'), tz, 'delivery', hours, [], 45)).toBe(true);
    expect(isValidSlot('2026-12-29T13:00:00+01:00', new Date('2026-12-29T10:00:00+01:00'), tz, 'delivery', hours, [], 45)).toBe(false);
  });
});

describe('helpers', () => {
  it('normalizes phone numbers', () => {
    expect(normalizePhone('0151 234 567 89')).toBe('+4915123456789');
    expect(normalizePhone('+49 2443 902138')).toBe('+492443902138');
    expect(normalizePhone('0049 2443 902138')).toBe('+492443902138');
  });
  it('parses and formats euros', () => {
    expect(parseEuro('12,50')).toBe(1250);
    expect(parseEuro('abc')).toBeNull();
    expect(eur(1250).replace(/\s/g, ' ')).toBe('12,50 €');
  });
});

import { computeStats, type StatOrder } from '@/lib/stats';
describe('stats', () => {
  const base: StatOrder = { number: 1, business_day: '2026-12-28', created_at: '2026-12-28T12:10:00+01:00', source: 'online', fulfillment: 'pickup', status: 'completed', payment_method: 'cash', payment_status: 'paid', total_cents: 1000, delivery_fee_cents: 0, received_at: '2026-12-28T12:10:00+01:00', accepted_at: '2026-12-28T12:12:00+01:00', ready_at: '2026-12-28T12:30:00+01:00', zone_name: null, cancel_reason: null, items: [{ number: '1', name: 'Döner', quantity: 2, unit_price_cents: 500 }] };
  it('sums revenue, excludes rejected orders and averages times', () => {
    const s = computeStats([base, { ...base, number: 2, total_cents: 2000, payment_status: 'open', source: 'counter' }, { ...base, number: 3, status: 'rejected', cancel_reason: 'Zu viel los' }], 'Europe/Berlin');
    expect(s.revenue).toBe(3000); expect(s.count).toBe(2); expect(s.lost).toBe(1); expect(s.reasons['Zu viel los']).toBe(1);
    expect(s.openCents).toBe(2000); expect(s.avgAcceptMin).toBe(2); expect(s.avgPrepMin).toBe(18);
    expect(s.hours.find(h => h.h === 12)!.cents).toBe(3000);
    expect(s.topItems[0].qty).toBe(4);
  });
});
