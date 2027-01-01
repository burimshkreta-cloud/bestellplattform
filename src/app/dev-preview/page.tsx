// Development-only preview of the shop with seed data (no database needed). Returns 404 in production.
import { notFound } from 'next/navigation';
import fs from 'node:fs';
import path from 'node:path';
import Shop from '@/components/shop/Shop';
import type { MenuItemFull } from '@/lib/pricing';

export const dynamic = 'force-dynamic';
export default function Preview() {
  if (process.env.NODE_ENV === 'production') notFound();
  const sql = fs.readFileSync(path.join(process.cwd(), 'supabase/seed/bodrum.sql'), 'utf8');
  const d = JSON.parse(sql.slice(sql.indexOf("'") + 1, sql.indexOf("'; r uuid")).replace(/''/g, "'"));
  const cats = d.c.map((c: [string, string, boolean], i: number) => ({ id: 'c' + i, name: c[0], description: c[0] === 'Pizza' ? 'Alle Pizzen 30 cm mit Tomatensauce, Gouda & Oregano.' : null, station: c[1], min: c[2] }));
  const groups = Object.fromEntries(d.g.map((g: [string, string, string, number, [string, number, boolean][]], gi: number) => [g[0], { id: 'g' + gi, name: g[1], kind: g[2], min_select: g[2] === 'single' ? 1 : 0, max_select: g[2] === 'single' ? 1 : null, free_selections: g[3], options: g[4].map((o, oi) => ({ id: `g${gi}o${oi}`, name: o[0], price_cents: o[1], is_default: o[2], is_available: true, sort: oi })) }]));
  const items: MenuItemFull[] = d.i.map((x: [string, number, string, string, number, string[]], i: number) => ({ id: 'i' + i, number: x[0], name: x[2], description: x[3] || null, price_cents: x[4], is_available: x[0] !== '17', station: cats[x[1]].station, category_id: 'c' + x[1], category_name: cats[x[1]].name, counts_toward_minimum: cats[x[1]].min, available_for: ['pickup', 'delivery', 'dine_in'], allergens: x[0] === '26' ? ['A', 'G'] : [], additives: [], image_url: null, groups: x[5].map(k => groups[k]), deposit_cents: cats[x[1]].min ? 0 : 25, deposit_type: cats[x[1]].min ? null : 'einweg' as const, content_amount: cats[x[1]].min ? null : 0.33, content_unit: cats[x[1]].min ? null : 'l' as const, is_popular: ['26', '1', '85'].includes(x[0]) }));
  const hours = [0, 1, 2, 3, 4, 5, 6].flatMap(wd => [{ kind: 'pickup', weekday: wd, opens: '00:00:00', closes: '23:59:00' }, { kind: 'delivery', weekday: wd, opens: '00:00:00', closes: '23:59:00' }]);
  return <div style={{ ['--brand' as string]: '#9bbd2a', ['--brand-ink' as string]: '#15190a' }}>
    <Shop restaurant={{ slug: 'bodrum', name: 'Bodrum Grill-House', street: 'Kölner Str. 52', zip: '53894', city: 'Mechernich-Kommern', phone: '02443 90 21 38', timezone: 'Europe/Berlin', logo_url: null, pickup_enabled: true, delivery_enabled: true, pay_cash: true, pay_card_on_site: true, pay_online: true, buffer: 10, pickup_lead: 15, pickup_minutes: [15, 20, 30], delivery_minutes: [30, 45, 60], delivery_lead: 30 }}
      footer={{ slug: 'bodrum', name: 'Bodrum Grill-House', legal_name: null, tagline: 'Döner, Pizza und Grill aus Kommern.', logo_url: null, street: 'Kölner Str. 52', zip: '53894', city: 'Mechernich-Kommern', phone: '02443 90 21 38', email: 'info@example.de', website_url: 'https://www.example.de', instagram_url: 'https://instagram.com/example', facebook_url: null, tiktok_url: null, google_maps_url: null, house_hours: [{ days: 'Montag, Mittwoch – Sonntag', time: '11:30 – 22:00' }, { days: 'Dienstag', time: 'Ruhetag' }], pay_cash: true, pay_card_on_site: true, pay_online: true, pickup_enabled: true, delivery_enabled: true }} unavailable={null} categories={cats.map((c: { id: string; name: string; description: string | null }) => ({ id: c.id, name: c.name, description: c.description }))} items={items}
      zones={d.z.map((z: [string, number], i: number) => ({ id: 'z' + i, name: z[0], min: z[1], fee: 200, zips: [i < 12 ? '53894' : '53879'] }))} hours={hours} closures={[]} />
  </div>;
}
