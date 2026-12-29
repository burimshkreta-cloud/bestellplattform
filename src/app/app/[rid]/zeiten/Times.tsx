'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { eur, parseEuro } from '@/lib/money';
import { WEEKDAYS } from '@/lib/hours';
import type { OpeningHour, Closure, DeliveryZone } from '@/lib/types';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function Times({ rid, hours: h0, closures: c0, zones: z0 }: { rid: string; hours: OpeningHour[]; closures: Closure[]; zones: DeliveryZone[] }) {
  const [hours, setHours] = useState(h0);
  const [closures, setClosures] = useState(c0);
  const [zones, setZones] = useState(z0);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const db = supabaseBrowser();
  const say = (ok: boolean, t: string) => { setMsg({ ok, t }); setTimeout(() => setMsg(null), 3000); };
  const err = (e: { message: string } | null) => { if (e) { say(false, e.message.includes('check') ? 'Ende muss nach Beginn liegen.' : e.message); return true; } say(true, 'Gespeichert'); return false; };

  async function addHour(kind: string, weekday: number) {
    const { data, error } = await db.from('opening_hours').insert({ restaurant_id: rid, kind, weekday, opens: '11:00', closes: '22:00' }).select().single();
    if (!err(error) && data) setHours(x => [...x, data]);
  }
  async function updHour(id: string, v: Partial<OpeningHour>) { const { error } = await db.from('opening_hours').update(v).eq('id', id); if (!err(error)) setHours(x => x.map(r => r.id === id ? { ...r, ...v } : r)); }
  async function delHour(id: string) { const { error } = await db.from('opening_hours').delete().eq('id', id); if (!err(error)) setHours(x => x.filter(r => r.id !== id)); }
  async function copyPickup() {
    await db.from('opening_hours').delete().eq('restaurant_id', rid).eq('kind', 'delivery');
    const rows = hours.filter(r => r.kind === 'pickup').map(r => ({ restaurant_id: rid, kind: 'delivery', weekday: r.weekday, opens: r.opens, closes: r.closes }));
    const { data, error } = await db.from('opening_hours').insert(rows).select();
    if (!err(error)) setHours(x => [...x.filter(r => r.kind !== 'delivery'), ...(data ?? [])]);
  }
  async function addClosure(form: FormData) {
    const date = String(form.get('date')); if (!date) return;
    const { data, error } = await db.from('closures').upsert({ restaurant_id: rid, date, reason: String(form.get('reason') || '') || null, open_override: form.get('open') === 'on' }, { onConflict: 'restaurant_id,date' }).select().single();
    if (!err(error) && data) setClosures(x => [...x.filter(c => c.date !== date), data].sort((a, b) => a.date.localeCompare(b.date)));
  }
  async function addZone() {
    const { data, error } = await db.from('delivery_zones').insert({ restaurant_id: rid, name: 'Neuer Ort', min_order_cents: 2000, fee_cents: 200, sort: zones.length }).select().single();
    if (!err(error) && data) setZones(x => [...x, data]);
  }
  async function updZone(id: string, v: Partial<DeliveryZone>) { const { error } = await db.from('delivery_zones').update(v).eq('id', id); if (!err(error)) setZones(x => x.map(r => r.id === id ? { ...r, ...v } : r)); }
  async function delZone(id: string) { const { error } = await db.from('delivery_zones').delete().eq('id', id); if (!err(error)) setZones(x => x.filter(r => r.id !== id)); }

  const Grid = ({ kind, title }: { kind: string; title: string }) => (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-2"><h2 className="font-display text-xl font-extrabold">{title}</h2>{kind === 'delivery' && <button className="btn btn-ghost btn-sm" onClick={copyPickup}>Wie Abholung übernehmen</button>}</div>
      <div className="mt-3 flex flex-col divide-y divide-line">
        {ORDER.map(wd => {
          const rows = hours.filter(r => r.kind === kind && r.weekday === wd).sort((a, b) => a.opens.localeCompare(b.opens));
          return (
            <div key={wd} className="flex flex-wrap items-center gap-2 py-2">
              <span className="w-28 font-semibold">{WEEKDAYS[wd]}</span>
              {rows.length === 0 && <span className="text-sm text-muted">geschlossen</span>}
              {rows.map(r => (
                <span key={r.id} className="flex items-center gap-1">
                  <input type="time" className="input min-h-9 w-28 py-1" defaultValue={r.opens.slice(0, 5)} onBlur={e => e.target.value && updHour(r.id, { opens: e.target.value })} aria-label="Öffnet" />
                  –<input type="time" className="input min-h-9 w-28 py-1" defaultValue={r.closes.slice(0, 5)} onBlur={e => e.target.value && updHour(r.id, { closes: e.target.value })} aria-label="Schließt" />
                  <button aria-label="Zeitfenster löschen" onClick={() => delHour(r.id)}><Trash2 size={14} /></button>
                </span>
              ))}
              <button className="btn btn-ghost btn-sm ml-auto" onClick={() => addHour(kind, wd)}><Plus size={14} />{rows.length ? 'Pause/zweites Fenster' : 'Öffnen'}</button>
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <main className="gutter flex flex-col gap-4 py-4">
      <h1 className="font-display text-2xl font-extrabold">Zeiten & Liefergebiete</h1>
      {msg && <p role="status" className={`fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-xl px-4 py-2 font-semibold shadow-lg ${msg.ok ? 'bg-fg text-bg' : 'bg-bad text-white'}`}>{msg.t}</p>}
      <div className="grid gap-4 xl:grid-cols-2"><Grid kind="pickup" title="Abholung & Hier essen" /><Grid kind="delivery" title="Lieferung" /></div>
      <section className="card p-4">
        <h2 className="font-display text-xl font-extrabold">Ausnahmen (Urlaub, Feiertage)</h2>
        <p className="text-sm text-muted">„Trotzdem geöffnet“ öffnet an einem sonst geschlossenen Tag (z. B. Feiertag am Ruhetag) mit den Zeiten des Vortags.</p>
        <form action={addClosure} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1"><span className="label">Datum</span><input name="date" type="date" required className="input" /></label>
          <label className="flex flex-1 flex-col gap-1"><span className="label">Grund</span><input name="reason" className="input" placeholder="z. B. Betriebsurlaub" /></label>
          <label className="flex items-center gap-2 pb-3 text-sm font-semibold"><input name="open" type="checkbox" className="h-5 w-5" />Trotzdem geöffnet</label>
          <button className="btn btn-brand">Hinzufügen</button>
        </form>
        <ul className="mt-3 flex flex-col gap-1">{closures.map(c => <li key={c.id} className="flex items-center gap-3 text-sm"><span className="num font-semibold">{new Date(c.date + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}</span><span className={c.open_override ? 'text-ok' : 'text-bad'}>{c.open_override ? 'geöffnet' : 'geschlossen'}</span><span className="text-muted">{c.reason}</span><button className="ml-auto" aria-label="Ausnahme löschen" onClick={async () => { const { error } = await db.from('closures').delete().eq('id', c.id); if (!err(error)) setClosures(x => x.filter(y => y.id !== c.id)); }}><Trash2 size={14} /></button></li>)}</ul>
      </section>
      <section className="card p-4">
        <div className="flex items-center justify-between"><h2 className="font-display text-xl font-extrabold">Liefergebiete</h2><button className="btn btn-ghost btn-sm" onClick={addZone}><Plus size={14} />Ort</button></div>
        <p className="text-sm text-muted">Mindestbestellwert ohne Getränke (Kategorien mit „zählt nicht“). Extra-Minuten werden zur Lieferzeit addiert.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-left text-muted"><th className="py-1">Ort</th><th>PLZ (optional)</th><th>Mindestwert</th><th>Gebühr</th><th>+ Min.</th><th>Aktiv</th><th></th></tr></thead>
            <tbody>{zones.map(z => (
              <tr key={z.id} className="border-t border-line">
                <td className="py-1 pr-2"><input className="input min-h-9 py-1" defaultValue={z.name} onBlur={e => e.target.value !== z.name && updZone(z.id, { name: e.target.value })} /></td>
                <td className="pr-2"><input className="input min-h-9 py-1" defaultValue={z.zip_codes.join(', ')} onBlur={e => updZone(z.id, { zip_codes: e.target.value.split(/[,\s]+/).filter(Boolean) })} /></td>
                <td className="pr-2"><input className="input num min-h-9 w-24 py-1 text-right" defaultValue={eur(z.min_order_cents).replace(/\s?€/, '')} onBlur={e => { const c = parseEuro(e.target.value); if (c !== null) updZone(z.id, { min_order_cents: c }); }} /></td>
                <td className="pr-2"><input className="input num min-h-9 w-20 py-1 text-right" defaultValue={eur(z.fee_cents).replace(/\s?€/, '')} onBlur={e => { const c = parseEuro(e.target.value); if (c !== null) updZone(z.id, { fee_cents: c }); }} /></td>
                <td className="pr-2"><input className="input num min-h-9 w-16 py-1 text-right" type="number" defaultValue={z.extra_minutes} onBlur={e => updZone(z.id, { extra_minutes: Number(e.target.value) || 0 })} /></td>
                <td><input type="checkbox" className="h-5 w-5" checked={z.active} onChange={e => updZone(z.id, { active: e.target.checked })} aria-label="Aktiv" /></td>
                <td><button aria-label="Ort löschen" onClick={() => delZone(z.id)}><Trash2 size={14} /></button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
