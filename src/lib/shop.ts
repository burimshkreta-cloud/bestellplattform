import 'server-only';
import { cache } from 'react';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { MenuItemFull, MenuGroup } from '@/lib/pricing';

/** Public fields of a restaurant that the shop may show. */
export const PUBLIC_RESTAURANT_FIELDS = 'id, slug, name, legal_name, street, zip, city, phone, email, timezone, logo_url, brand_color, impressum, privacy, tagline, website_url, instagram_url, facebook_url, tiktok_url, google_maps_url, house_hours, accepting_orders, pause_until, pause_reason, pickup_enabled, delivery_enabled, dine_in_enabled, pay_cash, pay_card_on_site, pay_online, stripe_charges_enabled, stripe_account_id, status, trial_ends_at, last_order_buffer_minutes, pickup_minutes, delivery_minutes, setup_complete' as const;

export type ShopData = Awaited<ReturnType<typeof loadShop>>;

/** Loads a shop by slug or custom domain. Returns null when unknown. */
export const loadShop = cache(async (slugOrDomain: string) => {
  const db = supabaseAdmin();
  const key = decodeURIComponent(slugOrDomain).toLowerCase();
  const clean = key.replace(/[^a-z0-9.-]/g, '');
  const { data: r } = await db.from('restaurants').select(PUBLIC_RESTAURANT_FIELDS).eq(clean.includes('.') ? 'custom_domain' : 'slug', clean).maybeSingle();
  if (!r) return null;
  const [cats, items, groups, options, links, zones, hours, closures] = await Promise.all([
    db.from('menu_categories').select('id, name, description, station, counts_toward_minimum, sort').eq('restaurant_id', r.id).eq('active', true).order('sort'),
    db.from('menu_items').select('id, category_id, number, name, description, price_cents, image_url, allergens, additives, station, available_for, is_available, sort, deposit_cents, deposit_type, content_amount, content_unit, is_popular').eq('restaurant_id', r.id).eq('active', true).order('sort'),
    db.from('modifier_groups').select('id, name, kind, min_select, max_select, free_selections, sort').eq('restaurant_id', r.id),
    db.from('modifier_options').select('id, group_id, name, price_cents, is_default, is_available, sort').eq('restaurant_id', r.id).order('sort'),
    db.from('item_modifier_groups').select('item_id, group_id, sort').eq('restaurant_id', r.id).order('sort'),
    db.from('delivery_zones').select('id, name, zip_codes, min_order_cents, fee_cents, extra_minutes, sort').eq('restaurant_id', r.id).eq('active', true).order('sort'),
    db.from('opening_hours').select('kind, weekday, opens, closes').eq('restaurant_id', r.id),
    db.from('closures').select('date, open_override, reason').eq('restaurant_id', r.id).gte('date', new Date(Date.now() - 86400000).toISOString().slice(0, 10)),
  ]);
  const catMap = new Map((cats.data ?? []).map(c => [c.id, c]));
  const groupMap = new Map<string, MenuGroup>((groups.data ?? []).map(g => [g.id, { ...g, options: [] }]));
  for (const o of options.data ?? []) groupMap.get(o.group_id)?.options.push(o);
  const itemGroups = new Map<string, MenuGroup[]>();
  for (const l of links.data ?? []) {
    const g = groupMap.get(l.group_id); if (!g) continue;
    itemGroups.set(l.item_id, [...(itemGroups.get(l.item_id) ?? []), g]);
  }
  const fullItems: MenuItemFull[] = (items.data ?? []).filter(i => catMap.has(i.category_id)).map(i => {
    const c = catMap.get(i.category_id)!;
    return {
      id: i.id, number: i.number, name: i.name, description: i.description, price_cents: i.price_cents, is_available: i.is_available,
      station: i.station ?? c.station, category_id: i.category_id, category_name: c.name, counts_toward_minimum: c.counts_toward_minimum,
      available_for: i.available_for, allergens: i.allergens, additives: i.additives, image_url: i.image_url, groups: itemGroups.get(i.id) ?? [],
      deposit_cents: i.deposit_cents, deposit_type: (i.deposit_type as 'einweg' | 'mehrweg' | null), content_amount: i.content_amount === null ? null : Number(i.content_amount), content_unit: (i.content_unit as 'l' | 'kg' | null), is_popular: i.is_popular,
    };
  });
  return {
    restaurant: r,
    categories: cats.data ?? [],
    items: fullItems,
    zones: zones.data ?? [],
    hours: hours.data ?? [],
    closures: closures.data ?? [],
  };
});

/** Whether the shop may take online orders at all (subscription and pause state). */
export function shopAvailability(r: NonNullable<ShopData>['restaurant']) {
  if (r.status === 'suspended') return { ok: false, reason: 'Online-Bestellungen sind derzeit nicht verfügbar.' };
  if (r.status === 'trial' && new Date(r.trial_ends_at).getTime() < Date.now()) return { ok: false, reason: 'Online-Bestellungen sind derzeit nicht verfügbar.' };
  if (!r.accepting_orders) {
    const until = r.pause_until ? ` bis ${new Date(r.pause_until).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: r.timezone })} Uhr` : '';
    return { ok: false, reason: `Gerade keine Online-Bestellungen${until}.${r.pause_reason ? ' ' + r.pause_reason : ''} Telefonisch: ${r.phone ?? ''}` };
  }
  return { ok: true as const, reason: null };
}
