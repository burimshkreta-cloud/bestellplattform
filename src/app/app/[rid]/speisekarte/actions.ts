'use server';
import { requireMember } from '@/lib/auth';
import { parseEuro } from '@/lib/money';
import type { Station } from '@/lib/types';

/** Imports menu rows (header: number;category;name;description;price;station;allergens;additives;modifier_groups;active;popular;content;unit;deposit;deposit_type). Matches by number. */
export async function importMenuCsv(rid: string, rows: string[][]) {
  const { db } = await requireMember(rid, ['owner', 'manager']);
  if (rows.length < 2) return { error: 'Die Datei ist leer.' };
  const head = rows[0].map(h => h.trim().toLowerCase());
  const col = (n: string) => head.indexOf(n);
  for (const need of ['number', 'category', 'name', 'price']) if (col(need) < 0) return { error: `Spalte „${need}“ fehlt in der ersten Zeile.` };
  const [{ data: cats }, { data: items }, { data: groups }] = await Promise.all([
    db.from('menu_categories').select('id, name').eq('restaurant_id', rid),
    db.from('menu_items').select('id, number').eq('restaurant_id', rid),
    db.from('modifier_groups').select('id, name, internal_name').eq('restaurant_id', rid),
  ]);
  const catByName = new Map((cats ?? []).map(c => [c.name.toLowerCase(), c.id]));
  const itemByNo = new Map((items ?? []).map(i => [i.number.toLowerCase(), i.id]));
  let created = 0, updated = 0; const errors: string[] = [];
  for (const [n, r] of rows.slice(1).entries()) {
    const get = (k: string) => (col(k) >= 0 ? r[col(k)] ?? '' : '').trim();
    const number = get('number'), name = get('name'), catName = get('category'); const price = parseEuro(get('price'));
    if (!number || !name || !catName || price === null) { errors.push(`Zeile ${n + 2}: Nummer, Name, Kategorie oder Preis fehlt`); continue; }
    let catId = catByName.get(catName.toLowerCase());
    if (!catId) {
      const { data } = await db.from('menu_categories').insert({ restaurant_id: rid, name: catName, sort: catByName.size }).select('id').single();
      if (!data) { errors.push(`Zeile ${n + 2}: Kategorie konnte nicht angelegt werden`); continue; }
      catId = data.id; catByName.set(catName.toLowerCase(), catId);
    }
    const st = get('station') as Station;
    const values = {
      restaurant_id: rid, category_id: catId, number, name, description: get('description') || null, price_cents: price,
      station: (['grill', 'pizza', 'kitchen', 'counter'] as Station[]).includes(st) ? st : null,
      allergens: get('allergens').split(/[\s,]+/).filter(Boolean).map(a => a.toUpperCase()),
      additives: get('additives').split(/[\s,]+/).filter(Boolean),
      active: get('active') === '' ? true : get('active') !== '0',
      ...(col('popular') >= 0 ? { is_popular: get('popular') === '1' } : {}),
      ...(col('content') >= 0 ? (() => { const n = Number(get('content').replace(',', '.')); const ok = get('content') !== '' && Number.isFinite(n) && n > 0; return { content_amount: ok ? n : null, content_unit: ok ? (get('unit') === 'kg' ? 'kg' : 'l') : null }; })() : {}),
      ...(col('deposit') >= 0 ? { deposit_cents: get('deposit') ? (parseEuro(get('deposit')) ?? 0) : 0 } : {}),
      ...(col('deposit_type') >= 0 ? { deposit_type: (['einweg', 'mehrweg'].includes(get('deposit_type').toLowerCase()) ? get('deposit_type').toLowerCase() : null) } : {}),
    };
    const existing = itemByNo.get(number.toLowerCase());
    let id = existing;
    if (existing) { const { error } = await db.from('menu_items').update(values).eq('id', existing); if (error) { errors.push(`Zeile ${n + 2}: ${error.message}`); continue; } updated++; }
    else { const { data, error } = await db.from('menu_items').insert({ ...values, sort: 1000 + n }).select('id').single(); if (error || !data) { errors.push(`Zeile ${n + 2}: ${error?.message}`); continue; } id = data.id; created++; }
    if (col('modifier_groups') >= 0 && id) {
      const wanted = get('modifier_groups').split('|').map(s => s.trim().toLowerCase()).filter(Boolean);
      const ids = wanted.map(w => (groups ?? []).find(g => (g.internal_name ?? '').toLowerCase() === w || g.name.toLowerCase() === w)?.id).filter(Boolean) as string[];
      await db.from('item_modifier_groups').delete().eq('item_id', id);
      if (ids.length) await db.from('item_modifier_groups').insert(ids.map((g, i) => ({ item_id: id!, group_id: g, restaurant_id: rid, sort: i })));
    }
  }
  if (errors.length && !created && !updated) return { error: errors.slice(0, 3).join(' · ') };
  return { created, updated, error: null as string | null, warnings: errors };
}
