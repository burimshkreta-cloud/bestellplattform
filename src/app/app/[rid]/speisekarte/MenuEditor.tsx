'use client';
import { useMemo, useState } from 'react';
import { Plus, Trash2, Download, Upload, ChevronUp, ChevronDown } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { eur, parseEuro } from '@/lib/money';
import type { MenuCategory, MenuItem, ModifierGroup, ModifierOption, Station } from '@/lib/types';
import type { Tables } from '@/lib/database.types';
import { STATION_LABEL } from '@/components/dash/orderBits';
import { toCsv, parseCsv } from '@/lib/csv';
import { importMenuCsv } from './actions';

type Link = Tables<'item_modifier_groups'>;
type Data = { cats: MenuCategory[]; items: MenuItem[]; groups: ModifierGroup[]; options: ModifierOption[]; links: Link[] };
const ALLERGENS = 'A B C D E F G H I J K L M N'.split(' ');
const ALLERGEN_LABEL: Record<string, string> = { A: 'Gluten', B: 'Krebstiere', C: 'Eier', D: 'Fisch', E: 'Erdnüsse', F: 'Soja', G: 'Milch', H: 'Schalenfrüchte', I: 'Sellerie', J: 'Senf', K: 'Sesam', L: 'Sulfite', M: 'Lupinen', N: 'Weichtiere' };

export default function MenuEditor({ rid, canEdit, initial }: { rid: string; canEdit: boolean; initial: Data }) {
  const [d, setD] = useState<Data>(initial);
  const [tab, setTab] = useState<'items' | 'groups'>('items');
  const [cat, setCat] = useState(initial.cats[0]?.id ?? '');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const db = supabaseBrowser();
  const say = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 3500); };
  const groupName = (g: ModifierGroup) => g.internal_name && d.groups.filter(x => x.name === g.name).length > 1 ? `${g.name} (${g.internal_name})` : g.name;

  type T4 = 'menu_items' | 'menu_categories' | 'modifier_groups' | 'modifier_options';
  async function patch(table: T4, id: string, values: Record<string, unknown>) {
    const { error } = await (db.from(table) as unknown as { update: (v: unknown) => { eq: (c: string, v: string) => PromiseLike<{ error: { message: string } | null }> } }).update(values).eq('id', id);
    if (error) return say(false, 'Speichern fehlgeschlagen: ' + error.message);
    const key = { menu_items: 'items', menu_categories: 'cats', modifier_groups: 'groups', modifier_options: 'options' }[table] as 'items';
    setD(x => ({ ...x, [key]: (x[key] as { id: string }[]).map(r => r.id === id ? { ...r, ...values } : r) }) as Data);
    say(true, 'Gespeichert');
  }
  async function available(item: MenuItem) {
    const { error } = await db.rpc('set_item_available', { p_item: item.id, p_available: !item.is_available });
    if (error) return say(false, error.message);
    setD(x => ({ ...x, items: x.items.map(i => i.id === item.id ? { ...i, is_available: !i.is_available } : i) }));
  }
  async function addItem() {
    const used = new Set(d.items.map(i => i.number));
    let n = d.items.length + 1; while (used.has(String(n))) n++;
    const { data, error } = await db.from('menu_items').insert({ restaurant_id: rid, category_id: cat, number: String(n), name: 'Neues Gericht', price_cents: 0, sort: d.items.length }).select().single();
    if (error || !data) return say(false, error?.message ?? 'Fehler');
    setD(x => ({ ...x, items: [...x.items, data] })); setOpen(data.id);
  }
  async function addCat() {
    const { data, error } = await db.from('menu_categories').insert({ restaurant_id: rid, name: 'Neue Kategorie', sort: d.cats.length }).select().single();
    if (error || !data) return say(false, error?.message ?? 'Fehler');
    setD(x => ({ ...x, cats: [...x.cats, data] })); setCat(data.id);
  }
  async function del(table: 'menu_items' | 'menu_categories' | 'modifier_groups' | 'modifier_options', id: string) {
    const { error } = await db.from(table).delete().eq('id', id);
    if (error) return say(false, error.message);
    const key = { menu_items: 'items', menu_categories: 'cats', modifier_groups: 'groups', modifier_options: 'options' }[table] as 'items';
    setD(x => ({ ...x, [key]: (x[key] as { id: string }[]).filter(r => r.id !== id) }) as Data);
  }
  async function move(c: MenuCategory, dir: -1 | 1) {
    const list = [...d.cats].sort((a, b) => a.sort - b.sort); const i = list.findIndex(x => x.id === c.id); const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const next = list.map((x, k) => ({ ...x, sort: k }));
    setD(x => ({ ...x, cats: next }));
    await Promise.all(next.map(x => db.from('menu_categories').update({ sort: x.sort }).eq('id', x.id)));
  }
  async function toggleLink(item: MenuItem, g: ModifierGroup) {
    const has = d.links.some(l => l.item_id === item.id && l.group_id === g.id);
    if (has) {
      const { error } = await db.from('item_modifier_groups').delete().eq('item_id', item.id).eq('group_id', g.id);
      if (!error) setD(x => ({ ...x, links: x.links.filter(l => !(l.item_id === item.id && l.group_id === g.id)) }));
    } else {
      const row = { item_id: item.id, group_id: g.id, restaurant_id: rid, sort: d.links.filter(l => l.item_id === item.id).length };
      const { error } = await db.from('item_modifier_groups').insert(row);
      if (!error) setD(x => ({ ...x, links: [...x.links, row] }));
    }
  }

  function exportCsv() {
    const rows = [['number', 'category', 'name', 'description', 'price', 'station', 'allergens', 'additives', 'modifier_groups', 'active', 'popular', 'content', 'unit', 'deposit', 'deposit_type']];
    for (const i of d.items) {
      const c = d.cats.find(x => x.id === i.category_id);
      rows.push([i.number, c?.name ?? '', i.name, i.description ?? '', (i.price_cents / 100).toFixed(2).replace('.', ','), i.station ?? '', i.allergens.join(' '), i.additives.join(' '),
        d.links.filter(l => l.item_id === i.id).map(l => d.groups.find(g => g.id === l.group_id)?.internal_name ?? d.groups.find(g => g.id === l.group_id)?.name).join('|'), i.active ? '1' : '0',
        i.is_popular ? '1' : '0', i.content_amount != null ? String(i.content_amount).replace('.', ',') : '', i.content_unit ?? '', i.deposit_cents ? (i.deposit_cents / 100).toFixed(2).replace('.', ',') : '', i.deposit_type ?? '']);
    }
    const blob = new Blob(['\ufeff' + toCsv(rows)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'speisekarte.csv'; a.click();
  }
  async function importCsv(file: File) {
    const rows = parseCsv(await file.text());
    const res = await importMenuCsv(rid, rows);
    if (res.error) return say(false, res.error);
    say(true, `${res.updated} aktualisiert, ${res.created} neu. Seite wird neu geladen …`);
    setTimeout(() => location.reload(), 1200);
  }

  const term = q.trim().toLowerCase();
  const shown = useMemo(() => term ? d.items.filter(i => i.number.toLowerCase() === term || i.name.toLowerCase().includes(term)) : d.items.filter(i => i.category_id === cat).sort((a, b) => a.sort - b.sort), [d.items, cat, term]);

  return (
    <main className="gutter flex flex-col gap-4 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Speisekarte</h1>
        {canEdit && <div className="flex rounded-xl bg-surface-2 p-1">{(['items', 'groups'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${tab === t ? 'bg-surface shadow' : 'text-muted'}`}>{t === 'items' ? 'Gerichte' : 'Optionen & Extras'}</button>)}</div>}
        <div className="ml-auto flex flex-wrap gap-2">
          <button className="btn btn-ghost btn-sm" onClick={exportCsv}><Download size={14} />CSV exportieren</button>
          {canEdit && <label className="btn btn-ghost btn-sm cursor-pointer"><Upload size={14} />CSV importieren<input type="file" accept=".csv,text/csv" className="hidden" onChange={e => e.target.files?.[0] && importCsv(e.target.files[0])} /></label>}
        </div>
      </div>
      {!canEdit && <p className="text-sm text-muted">Sie können Gerichte als ausverkauft markieren. Preise und Texte ändert der Inhaber.</p>}
      {msg && <p role="status" className={`fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-xl px-4 py-2 font-semibold shadow-lg ${msg.ok ? 'bg-fg text-bg' : 'bg-bad text-white'}`}>{msg.text}</p>}

      {tab === 'items' ? (
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-1">
            <input className="input mb-2" placeholder="Suchen: Nummer oder Name" value={q} onChange={e => setQ(e.target.value)} />
            {[...d.cats].sort((a, b) => a.sort - b.sort).map(c => (
              <div key={c.id} className={`flex items-center gap-1 rounded-xl px-2 ${cat === c.id && !term ? 'bg-fg text-bg' : ''}`}>
                <button className="flex-1 py-2 text-left font-semibold" onClick={() => { setCat(c.id); setQ(''); }}>{c.name} <span className="num text-xs opacity-60">{d.items.filter(i => i.category_id === c.id).length}</span>{!c.active && <span className="ml-1 text-xs opacity-60">(aus)</span>}</button>
                {canEdit && <><button aria-label="Nach oben" onClick={() => move(c, -1)}><ChevronUp size={16} /></button><button aria-label="Nach unten" onClick={() => move(c, 1)}><ChevronDown size={16} /></button></>}
              </div>
            ))}
            {canEdit && <button className="btn btn-ghost btn-sm mt-2" onClick={addCat}><Plus size={14} />Kategorie</button>}
          </aside>
          <section className="flex min-w-0 flex-col gap-2">
            {canEdit && !term && d.cats.find(c => c.id === cat) && <CategoryBar c={d.cats.find(c => c.id === cat)!} onPatch={v => patch('menu_categories', cat, v)} onDelete={() => { if (d.items.some(i => i.category_id === cat)) say(false, 'Bitte zuerst die Gerichte der Kategorie verschieben oder löschen.'); else del('menu_categories', cat); }} />}
            {shown.map(i => (
              <div key={i.id} className="card">
                <div className="flex items-center gap-3 p-3">
                  <span className="num w-12 text-sm font-bold text-bad">{i.number}</span>
                  <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === i.id ? null : i.id)}><b>{i.name}</b>{i.is_popular && <span className="ml-2 text-xs font-bold text-brand">★ Beliebt</span>}{!i.active && <span className="ml-2 text-xs text-muted">ausgeblendet</span>}<span className="block truncate text-sm text-muted">{i.description}</span></button>
                  <span className="num font-bold">{eur(i.price_cents)}</span>
                  <button onClick={() => available(i)} className={`pill min-h-8 px-3 ${i.is_available ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}>{i.is_available ? 'Verfügbar' : 'Ausverkauft'}</button>
                </div>
                {open === i.id && canEdit && (
                  <ItemForm item={i} cats={d.cats} groups={d.groups} groupName={groupName} links={d.links.filter(l => l.item_id === i.id)}
                    onPatch={v => patch('menu_items', i.id, v)} onToggle={g => toggleLink(i, g)} onDelete={() => del('menu_items', i.id)} />
                )}
              </div>
            ))}
            {canEdit && !term && cat && <button className="btn btn-ghost" onClick={addItem}><Plus size={16} />Gericht hinzufügen</button>}
          </section>
        </div>
      ) : (
        <Groups rid={rid} d={d} setD={setD} patch={patch} del={del} say={say} groupName={groupName} />
      )}
    </main>
  );
}

function CategoryBar({ c, onPatch, onDelete }: { c: MenuCategory; onPatch: (v: Record<string, unknown>) => void; onDelete: () => void }) {
  return (
    <div className="card flex flex-wrap items-end gap-3 p-3">
      <label className="flex min-w-40 flex-1 flex-col gap-1"><span className="label">Kategorie</span><input className="input" defaultValue={c.name} onBlur={e => e.target.value !== c.name && onPatch({ name: e.target.value })} /></label>
      <label className="flex flex-col gap-1"><span className="label">Station</span>
        <select className="input" value={c.station} onChange={e => onPatch({ station: e.target.value as Station })}>{(['grill', 'pizza', 'kitchen', 'counter'] as Station[]).map(s => <option key={s} value={s}>{STATION_LABEL[s]}</option>)}</select></label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={c.counts_toward_minimum} onChange={e => onPatch({ counts_toward_minimum: e.target.checked })} />Zählt zum Mindestbestellwert</label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={c.active} onChange={e => onPatch({ active: e.target.checked })} />Im Shop sichtbar</label>
      <button className="btn btn-ghost btn-sm" onClick={onDelete}><Trash2 size={14} />Löschen</button>
    </div>
  );
}

function ItemForm({ item, cats, groups, groupName, links, onPatch, onToggle, onDelete }: { item: MenuItem; cats: MenuCategory[]; groups: ModifierGroup[]; groupName: (g: ModifierGroup) => string; links: Link[]; onPatch: (v: Record<string, unknown>) => void; onToggle: (g: ModifierGroup) => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2">
      <label className="flex flex-col gap-1"><span className="label">Nummer</span><input className="input num" defaultValue={item.number} onBlur={e => e.target.value.trim() && e.target.value !== item.number && onPatch({ number: e.target.value.trim() })} /></label>
      <label className="flex flex-col gap-1"><span className="label">Preis (€)</span><input className="input num" inputMode="decimal" defaultValue={(item.price_cents / 100).toFixed(2).replace('.', ',')} onBlur={e => { const c = parseEuro(e.target.value); if (c !== null && c !== item.price_cents) onPatch({ price_cents: c }); }} /></label>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Name</span><input className="input" defaultValue={item.name} onBlur={e => e.target.value.trim() && e.target.value !== item.name && onPatch({ name: e.target.value.trim() })} /></label>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Beschreibung</span><input className="input" defaultValue={item.description ?? ''} onBlur={e => e.target.value !== (item.description ?? '') && onPatch({ description: e.target.value || null })} /></label>
      <label className="flex flex-col gap-1"><span className="label">Kategorie</span><select className="input" value={item.category_id} onChange={e => onPatch({ category_id: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="flex flex-col gap-1"><span className="label">Station (leer = wie Kategorie)</span><select className="input" value={item.station ?? ''} onChange={e => onPatch({ station: e.target.value || null })}><option value="">wie Kategorie</option>{(['grill', 'pizza', 'kitchen', 'counter'] as Station[]).map(s => <option key={s} value={s}>{STATION_LABEL[s]}</option>)}</select></label>
      <div className="sm:col-span-2"><span className="label">Allergene</span>
        <div className="mt-1 flex flex-wrap gap-1.5">{ALLERGENS.map(a => <button key={a} className="chip min-h-8 py-0.5 text-sm" title={ALLERGEN_LABEL[a]} aria-pressed={item.allergens.includes(a)} onClick={() => onPatch({ allergens: item.allergens.includes(a) ? item.allergens.filter(x => x !== a) : [...item.allergens, a].sort() })}>{a} · {ALLERGEN_LABEL[a]}</button>)}</div></div>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Zusatzstoffe (Ziffern, mit Komma)</span><input className="input" defaultValue={item.additives.join(', ')} onBlur={e => onPatch({ additives: e.target.value.split(/[,\s]+/).filter(Boolean) })} /></label>
      <fieldset className="grid gap-3 rounded-xl border border-line p-3 sm:col-span-2 sm:grid-cols-4">
        <legend className="px-1 text-sm font-bold">Getränke: Inhalt und Pfand <span className="font-normal text-muted">(Pflichtangaben für den Grundpreis)</span></legend>
        <label className="flex flex-col gap-1"><span className="label">Inhalt</span><input className="input num" inputMode="decimal" placeholder="z. B. 0,33" defaultValue={item.content_amount != null ? String(item.content_amount).replace('.', ',') : ''} onBlur={e => { const v = e.target.value.trim().replace(',', '.'); const n = v === '' ? null : Number(v); if (n === null || (Number.isFinite(n) && n > 0)) onPatch({ content_amount: n, content_unit: n === null ? null : (item.content_unit ?? 'l') }); }} /></label>
        <label className="flex flex-col gap-1"><span className="label">Einheit</span><select className="input" value={item.content_unit ?? 'l'} onChange={e => onPatch({ content_unit: e.target.value })}><option value="l">Liter</option><option value="kg">Kilogramm</option></select></label>
        <label className="flex flex-col gap-1"><span className="label">Pfand (€)</span><input className="input num" inputMode="decimal" placeholder="0,00" defaultValue={item.deposit_cents ? (item.deposit_cents / 100).toFixed(2).replace('.', ',') : ''} onBlur={e => { const c = e.target.value.trim() === '' ? 0 : parseEuro(e.target.value); if (c !== null && c !== item.deposit_cents) onPatch({ deposit_cents: c }); }} /></label>
        <label className="flex flex-col gap-1"><span className="label">Flasche</span><select className="input" value={item.deposit_type ?? ''} onChange={e => onPatch({ deposit_type: e.target.value || null })}><option value="">keine Angabe</option><option value="einweg">Einweg</option><option value="mehrweg">Mehrweg</option></select></label>
      </fieldset>
      <div className="sm:col-span-2"><span className="label">Optionen bei diesem Gericht</span>
        <div className="mt-1 flex flex-wrap gap-1.5">{groups.map(g => <button key={g.id} className="chip min-h-8 py-0.5 text-sm" aria-pressed={links.some(l => l.group_id === g.id)} onClick={() => onToggle(g)}>{groupName(g)}</button>)}</div></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={item.active} onChange={e => onPatch({ active: e.target.checked })} />Im Shop sichtbar</label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={item.is_popular} onChange={e => onPatch({ is_popular: e.target.checked })} />Unter „Beliebt“ zeigen</label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={!item.available_for.includes('dine_in')} onChange={e => onPatch({ available_for: e.target.checked ? ['pickup', 'delivery'] : ['pickup', 'delivery', 'dine_in'] })} />Nur zum Mitnehmen</label>
        {confirm ? <><span className="text-sm font-semibold text-bad">Wirklich löschen?</span><button className="btn btn-bad btn-sm" onClick={onDelete}>Ja, löschen</button><button className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>Nein</button></>
          : <button className="btn btn-ghost btn-sm ml-auto" onClick={() => setConfirm(true)}><Trash2 size={14} />Gericht löschen</button>}
      </div>
    </div>
  );
}

function Groups({ rid, d, setD, patch, del, say, groupName }: { rid: string; d: Data; setD: React.Dispatch<React.SetStateAction<Data>>; patch: (t: 'modifier_groups' | 'modifier_options', id: string, v: Record<string, unknown>) => void; del: (t: 'modifier_groups' | 'modifier_options', id: string) => void; say: (ok: boolean, t: string) => void; groupName: (g: ModifierGroup) => string }) {
  const db = supabaseBrowser();
  async function addGroup() {
    const { data, error } = await db.from('modifier_groups').insert({ restaurant_id: rid, name: 'Neue Gruppe', kind: 'multi', sort: d.groups.length }).select().single();
    if (error || !data) return say(false, error?.message ?? 'Fehler');
    setD(x => ({ ...x, groups: [...x.groups, data] }));
  }
  async function addOption(g: ModifierGroup) {
    const { data, error } = await db.from('modifier_options').insert({ restaurant_id: rid, group_id: g.id, name: 'Neue Option', price_cents: 0, sort: d.options.filter(o => o.group_id === g.id).length }).select().single();
    if (error || !data) return say(false, error?.message ?? 'Fehler');
    setD(x => ({ ...x, options: [...x.options, data] }));
  }
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {d.groups.map(g => (
        <div key={g.id} className="card flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-40 flex-1 flex-col gap-1"><span className="label">Gruppe {g.internal_name && <span className="font-normal">({g.internal_name})</span>}</span><input className="input" defaultValue={g.name} onBlur={e => e.target.value !== g.name && patch('modifier_groups', g.id, { name: e.target.value })} /></label>
            <label className="flex flex-col gap-1"><span className="label">Art</span>
              <select className="input" value={g.kind} onChange={e => { const k = e.target.value; patch('modifier_groups', g.id, { kind: k, min_select: k === 'single' ? 1 : 0, max_select: k === 'single' ? 1 : null }); }}>
                <option value="single">Eine Auswahl (Pflicht)</option><option value="multi">Mehrere Extras</option><option value="remove">„Ohne …“</option>
              </select></label>
            <label className="flex w-28 flex-col gap-1"><span className="label">Inklusive</span><input className="input num" type="number" min={0} defaultValue={g.free_selections} onBlur={e => patch('modifier_groups', g.id, { free_selections: Math.max(0, Number(e.target.value) || 0) })} /></label>
          </div>
          <p className="text-xs text-muted">Bei {d.links.filter(l => l.group_id === g.id).length} Gerichten · „Inklusive“ = so viele Extras sind kostenlos (z. B. Partyblech).</p>
          <ul className="flex flex-col gap-1">
            {d.options.filter(o => o.group_id === g.id).sort((a, b) => a.sort - b.sort).map(o => (
              <li key={o.id} className="flex items-center gap-2">
                <input className="input min-h-9 flex-1 py-1" defaultValue={o.name} onBlur={e => e.target.value !== o.name && patch('modifier_options', o.id, { name: e.target.value })} />
                <input className="input num min-h-9 w-24 py-1 text-right" inputMode="decimal" defaultValue={(o.price_cents / 100).toFixed(2).replace('.', ',')} onBlur={e => { const c = parseEuro(e.target.value); if (c !== null && c !== o.price_cents) patch('modifier_options', o.id, { price_cents: c }); }} aria-label="Aufpreis" />
                {g.kind === 'single' && <label className="flex items-center gap-1 text-xs"><input type="radio" name={'def-' + g.id} checked={o.is_default} onChange={async () => { for (const x of d.options.filter(y => y.group_id === g.id && y.is_default)) await patch('modifier_options', x.id, { is_default: false }); patch('modifier_options', o.id, { is_default: true }); }} />Standard</label>}
                <button className={`pill min-h-8 ${o.is_available ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`} onClick={() => patch('modifier_options', o.id, { is_available: !o.is_available })}>{o.is_available ? 'da' : 'aus'}</button>
                <button aria-label="Option löschen" onClick={() => del('modifier_options', o.id)}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2"><button className="btn btn-ghost btn-sm" onClick={() => addOption(g)}><Plus size={14} />Option</button><button className="btn btn-ghost btn-sm ml-auto" onClick={() => del('modifier_groups', g.id)}><Trash2 size={14} />Gruppe löschen</button></div>
          <span className="sr-only">{groupName(g)}</span>
        </div>
      ))}
      <button className="btn btn-ghost" onClick={addGroup}><Plus size={16} />Neue Optionsgruppe</button>
    </div>
  );
}
