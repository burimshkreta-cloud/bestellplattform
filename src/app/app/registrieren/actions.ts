'use server';
import { z } from 'zod';
import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { rateLimit } from '@/lib/rate-limit';

const RESERVED = new Set(['www', 'app', 'admin', 'api', 'mail', 'shop', 'hilfe', 'support', 'demo', 'static']);
export const slugify = async (s: string) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const Input = z.object({
  restaurant: z.string().trim().min(2, 'Bitte den Namen des Restaurants angeben.').max(80),
  city: z.string().trim().min(2, 'Bitte den Ort angeben.').max(60),
  street: z.string().trim().max(120),
  zip: z.string().trim().max(10),
  phone: z.string().trim().max(30),
  name: z.string().trim().min(2, 'Bitte Ihren Namen angeben.').max(80),
  email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail angeben.'),
  password: z.string().min(8, 'Das Passwort braucht mindestens 8 Zeichen.').max(72),
  terms: z.literal(true, { message: 'Bitte AGB und Auftragsverarbeitung akzeptieren.' }),
});

export async function register(raw: unknown) {
  const p = Input.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  const ip = ((await headers()).get('x-nf-client-connection-ip') || (await headers()).get('x-forwarded-for') || 'x').split(',')[0];
  if (!(await rateLimit(`signup:${ip}`, 3, 3600))) return { error: 'Zu viele Registrierungen. Bitte später erneut versuchen.' };
  const db = supabaseAdmin();

  let slug = await slugify(d.restaurant);
  if (slug.length < 3 || RESERVED.has(slug)) slug = (await slugify(`${d.restaurant}-${d.city}`)) || 'restaurant';
  for (let i = 2; ; i++) {
    const { data } = await db.from('restaurants').select('id').eq('slug', slug).maybeSingle();
    if (!data) break;
    slug = `${(await slugify(d.restaurant)).slice(0, 36)}-${i}`;
  }

  const { data: u, error: ue } = await db.auth.admin.createUser({ email: d.email, password: d.password, email_confirm: true, user_metadata: { name: d.name } });
  if (ue || !u.user) return { error: ue?.message?.includes('already') ? 'Diese E-Mail ist schon registriert. Bitte anmelden.' : 'Konto konnte nicht angelegt werden.' };

  const { data: r, error: re } = await db.from('restaurants').insert({ slug, name: d.restaurant, city: d.city, street: d.street || null, zip: d.zip || null, phone: d.phone || null, email: d.email }).select('id').single();
  if (re || !r) { await db.auth.admin.deleteUser(u.user.id); return { error: 'Restaurant konnte nicht angelegt werden.' }; }
  await db.from('memberships').insert({ user_id: u.user.id, restaurant_id: r.id, role: 'owner', display_name: d.name });
  await db.from('audit_log').insert({ restaurant_id: r.id, actor: u.user.id, action: 'signup', data: { terms_accepted_at: new Date().toISOString(), ip } });

  // Sensible defaults the owner can change in the setup checklist
  const hours = [0, 1, 2, 3, 4, 5, 6].flatMap(wd => [{ restaurant_id: r.id, kind: 'pickup', weekday: wd, opens: '11:00', closes: '22:00' }, { restaurant_id: r.id, kind: 'delivery', weekday: wd, opens: '11:30', closes: '21:30' }]);
  await db.from('opening_hours').insert(hours);
  await db.from('delivery_zones').insert({ restaurant_id: r.id, name: d.city, min_order_cents: 1500, fee_cents: 200 });
  const { data: cats } = await db.from('menu_categories').insert([
    { restaurant_id: r.id, name: 'Hauptgerichte', station: 'grill', sort: 0 },
    { restaurant_id: r.id, name: 'Beilagen', station: 'kitchen', sort: 1 },
    { restaurant_id: r.id, name: 'Getränke', station: 'counter', counts_toward_minimum: false, sort: 2 },
  ]).select('id, name');
  const { data: g } = await db.from('modifier_groups').insert([
    { restaurant_id: r.id, name: 'Fleisch', kind: 'single', min_select: 1, max_select: 1, sort: 0 },
    { restaurant_id: r.id, name: 'Ohne', kind: 'remove', sort: 1 },
    { restaurant_id: r.id, name: 'Extras', kind: 'multi', sort: 2 },
  ]).select('id, name');
  const gid = (n: string) => g!.find(x => x.name === n)!.id;
  await db.from('modifier_options').insert([
    { restaurant_id: r.id, group_id: gid('Fleisch'), name: 'Kalb', is_default: true, sort: 0 }, { restaurant_id: r.id, group_id: gid('Fleisch'), name: 'Hähnchen', sort: 1 },
    ...['Zwiebeln', 'Tomaten', 'Salat', 'Soße'].map((n, i) => ({ restaurant_id: r.id, group_id: gid('Ohne'), name: n, sort: i })),
    { restaurant_id: r.id, group_id: gid('Extras'), name: 'Käse', price_cents: 100, sort: 0 }, { restaurant_id: r.id, group_id: gid('Extras'), name: 'Extra Fleisch', price_cents: 250, sort: 1 },
  ]);
  const main = cats!.find(c => c.name === 'Hauptgerichte')!.id, drinks = cats!.find(c => c.name === 'Getränke')!.id;
  const { data: items } = await db.from('menu_items').insert([
    { restaurant_id: r.id, category_id: main, number: '1', name: 'Döner Kebab (Beispiel)', description: 'Im Fladenbrot mit Salat und Soße', price_cents: 750, sort: 0 },
    { restaurant_id: r.id, category_id: drinks, number: '50', name: 'Ayran (Beispiel)', price_cents: 200, sort: 1 },
  ]).select('id, number');
  const doener = items!.find(i => i.number === '1')!.id;
  await db.from('item_modifier_groups').insert(['Fleisch', 'Ohne', 'Extras'].map((n, i) => ({ item_id: doener, group_id: gid(n), restaurant_id: r.id, sort: i })));
  return { ok: true, rid: r.id };
}
