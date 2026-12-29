// Pure order engine: validates a cart against the menu and computes prices in cents.
// Used on the server for every order; the client uses it only to show live totals.
import type { ModifierSnapshot } from '@/lib/types';

export type MenuOption = { id: string; name: string; price_cents: number; is_default: boolean; is_available: boolean; sort: number };
export type MenuGroup = { id: string; name: string; kind: 'single' | 'multi' | 'remove'; min_select: number; max_select: number | null; free_selections: number; options: MenuOption[] };
export type MenuItemFull = {
  id: string; number: string; name: string; description: string | null; price_cents: number; is_available: boolean;
  station: string; category_id: string; category_name: string; counts_toward_minimum: boolean;
  available_for: string[]; allergens: string[]; additives: string[]; image_url: string | null; groups: MenuGroup[];
};
export type CartLine = { itemId: string; qty: number; optionIds: string[]; note?: string };
export type PricedLine = {
  menu_item_id: string; number: string; name: string; category_name: string; counts_toward_minimum: boolean;
  unit_price_cents: number; quantity: number; station: string; note: string | null; modifiers: ModifierSnapshot[];
};

export class CartError extends Error {}

/** Default option ids for an item (used to prefill the options sheet). */
export function defaultOptionIds(item: MenuItemFull) {
  return item.groups.flatMap(g => g.kind === 'single' ? (g.options.find(o => o.is_default && o.is_available) ?? g.options.find(o => o.is_available) ?? []) : []).flatMap(o => Array.isArray(o) ? o : [o.id]);
}

export function priceLine(item: MenuItemFull, line: CartLine): PricedLine {
  if (!item.is_available) throw new CartError(`${item.number} ${item.name} ist gerade ausverkauft.`);
  if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 50) throw new CartError(`Ungültige Menge bei ${item.name}.`);
  const chosen = new Set(line.optionIds);
  const known = new Set(item.groups.flatMap(g => g.options.map(o => o.id)));
  for (const id of chosen) if (!known.has(id)) throw new CartError(`Ungültige Auswahl bei ${item.name}. Bitte neu hinzufügen.`);
  let unit = item.price_cents;
  const mods: ModifierSnapshot[] = [];
  for (const g of item.groups) {
    const picked = g.options.filter(o => chosen.has(o.id));
    for (const o of picked) if (!o.is_available) throw new CartError(`„${o.name}“ ist gerade nicht verfügbar (${item.name}).`);
    if (picked.length < g.min_select) throw new CartError(`Bitte bei ${item.name} „${g.name}“ auswählen.`);
    const max = g.kind === 'single' ? 1 : g.max_select;
    if (max != null && picked.length > max) throw new CartError(`Bei ${item.name} „${g.name}“ höchstens ${max} auswählen.`);
    // The most expensive N selections are free (e.g. party tray: 4 toppings included)
    const freeIds = new Set([...picked].sort((a, b) => b.price_cents - a.price_cents).slice(0, g.free_selections).map(o => o.id));
    for (const o of [...picked].sort((a, b) => a.sort - b.sort)) {
      const price = g.kind === 'remove' || freeIds.has(o.id) ? 0 : o.price_cents;
      unit += price;
      mods.push({ group: g.name, option: o.name, kind: g.kind, price_cents: price });
    }
  }
  const note = (line.note ?? '').trim().slice(0, 140) || null;
  return {
    menu_item_id: item.id, number: item.number, name: item.name, category_name: item.category_name,
    counts_toward_minimum: item.counts_toward_minimum, unit_price_cents: unit, quantity: line.qty,
    station: item.station, note, modifiers: mods,
  };
}

export type Totals = { lines: PricedLine[]; subtotal: number; minimumBase: number; fee: number; total: number };

export function priceCart(items: Map<string, MenuItemFull>, cart: CartLine[], fulfillment: string, feeCents = 0): Totals {
  if (!cart.length) throw new CartError('Der Warenkorb ist leer.');
  if (cart.length > 60) throw new CartError('Zu viele Positionen in einer Bestellung.');
  const lines = cart.map(l => {
    const item = items.get(l.itemId);
    if (!item) throw new CartError('Ein Artikel ist nicht mehr auf der Karte. Bitte den Warenkorb prüfen.');
    if (!item.available_for.includes(fulfillment)) throw new CartError(`${item.name} gibt es nicht für diese Bestellart.`);
    return priceLine(item, l);
  });
  const subtotal = lines.reduce((s, l) => s + l.unit_price_cents * l.quantity, 0);
  const minimumBase = lines.filter(l => l.counts_toward_minimum).reduce((s, l) => s + l.unit_price_cents * l.quantity, 0);
  const fee = fulfillment === 'delivery' ? feeCents : 0;
  return { lines, subtotal, minimumBase, fee, total: subtotal + fee };
}
