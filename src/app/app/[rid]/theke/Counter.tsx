'use client';
import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { eur } from '@/lib/money';
import { priceCart, priceLine, defaultOptionIds, CartError, type MenuItemFull, type CartLine } from '@/lib/pricing';
import { createCounterOrder, lookupCustomer } from './actions';

type Zone = { id: string; name: string; min: number; fee: number };
type F = 'pickup' | 'delivery' | 'dine_in';

export default function Counter(p: { rid: string; items: MenuItemFull[]; categories: { id: string; name: string }[]; zones: Zone[]; pickupMinutes: number[]; deliveryMinutes: number[] }) {
  const itemMap = useMemo(() => new Map(p.items.map(i => [i.id, i])), [p.items]);
  const [cat, setCat] = useState(p.categories[0]?.id);
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [f, setF] = useState<F>('pickup');
  const [source, setSource] = useState<'counter' | 'phone'>('counter');
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [street, setStreet] = useState(''); const [zoneId, setZoneId] = useState('');
  const [note, setNote] = useState(''); const [payment, setPayment] = useState<'cash' | 'card_on_site'>('cash'); const [paid, setPaid] = useState(false);
  const [given, setGiven] = useState(0);
  const [regular, setRegular] = useState<string | null>(null);
  const [sheet, setSheet] = useState<MenuItemFull | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const idem = useRef(crypto.randomUUID());
  const search = useRef<HTMLInputElement>(null);
  const zone = p.zones.find(z => z.id === zoneId);
  const minutes = f === 'delivery' ? p.deliveryMinutes : p.pickupMinutes;
  const [mins, setMins] = useState<number | null>(null);
  let totals: ReturnType<typeof priceCart> | null = null;
  try { totals = cart.length ? priceCart(itemMap, cart, f, zone?.fee ?? 0) : null; } catch { totals = null; }

  const term = q.trim().toLowerCase();
  const list = term ? p.items.filter(i => i.number.toLowerCase() === term || i.number.toLowerCase().startsWith(term) || (!/^\d/.test(term) && i.name.toLowerCase().includes(term))) : p.items.filter(i => i.category_id === cat);
  const addLine = (l: CartLine) => setCart(c => { const k = (x: CartLine) => x.itemId + [...x.optionIds].sort().join() + (x.note ?? ''); const ex = c.find(x => k(x) === k(l)); return ex ? c.map(x => x === ex ? { ...x, qty: x.qty + l.qty } : x) : [...c, l]; });
  const choose = (i: MenuItemFull) => { if (!i.is_available) return; if (i.groups.length) setSheet(i); else addLine({ itemId: i.id, qty: 1, optionIds: [] }); setQ(''); };
  const reset = () => { setCart([]); setName(''); setPhone(''); setStreet(''); setZoneId(''); setNote(''); setPaid(false); setGiven(0); setRegular(null); setMins(null); idem.current = crypto.randomUUID(); search.current?.focus(); };

  async function onPhoneBlur() {
    if (phone.replace(/\D/g, '').length < 6) return;
    const c = await lookupCustomer(p.rid, phone);
    if (c) { setRegular(`Stammkunde · ${c.order_count} Bestellungen${c.notes ? ' · ' + c.notes : ''}`); if (!name) setName(c.name ?? ''); if (!street && c.last_street) { setStreet(c.last_street); setZoneId(c.last_zone_id ?? ''); } }
    else setRegular(null);
  }
  async function submit() {
    if (!totals) return;
    setBusy(true); setMsg(null);
    const res = await createCounterOrder({ rid: p.rid, source, fulfillment: f, cart, customer: { name, phone }, delivery: f === 'delivery' ? { street, zoneId: zoneId || null } : undefined, minutes: mins ?? minutes[0] ?? 15, payment, paid, note: note || undefined, idempotencyKey: idem.current });
    setBusy(false);
    if ('error' in res && res.error) return setMsg({ ok: false, text: res.error });
    setMsg({ ok: true, text: `Bon #${res.number} ist in der Küche.${res.belowMinimum ? ` Hinweis: ${eur(res.belowMinimum)} unter Mindestbestellwert.` : ''}` });
    reset();
  }

  return (
    <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section className="gutter flex min-w-0 flex-col gap-3 overflow-y-auto py-4">
        <input ref={search} autoFocus className="input text-lg" placeholder="Nummer eintippen + Enter, z. B. 65 · oder Name" value={q} onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { const hit = p.items.find(i => i.number.toLowerCase() === term) ?? (list.length === 1 ? list[0] : null); if (hit) choose(hit); else setMsg({ ok: false, text: 'Keine eindeutige Nummer gefunden.' }); } }} />
        {!term && <div className="flex flex-wrap gap-1.5">{p.categories.map(c => <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${cat === c.id ? 'border-brand bg-brand text-brand-ink' : 'border-line bg-surface'}`}>{c.name}</button>)}</div>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {list.map(i => (
            <button key={i.id} disabled={!i.is_available} onClick={() => choose(i)} className="card flex min-h-24 flex-col items-start gap-0.5 p-3 text-left active:scale-[.98] disabled:opacity-40">
              <span className="num text-xs font-bold text-bad">{i.number}</span><b className="leading-tight">{i.name}</b>
              <span className="num mt-auto font-bold">{eur(i.price_cents)}{!i.is_available && <span className="ml-1 font-sans text-xs text-bad">ausverkauft</span>}</span>
            </button>
          ))}
        </div>
      </section>

      <aside className="flex min-h-0 flex-col border-t border-line bg-surface lg:border-t-0 lg:border-l">
        <div className="flex flex-col gap-2 border-b border-line p-4">
          <div className="flex items-center justify-between"><h1 className="font-display text-xl font-extrabold">Neue Bestellung</h1>{cart.length > 0 && <button className="btn btn-ghost btn-sm" onClick={reset}>Leeren</button>}</div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1">{(['pickup', 'delivery', 'dine_in'] as F[]).map(x => <button key={x} aria-pressed={f === x} onClick={() => { setF(x); setMins(null); }} className={`rounded-lg py-2 text-sm font-bold ${f === x ? 'bg-surface shadow' : 'text-muted'}`}>{{ pickup: 'Abholung', delivery: 'Lieferung', dine_in: 'Hier essen' }[x]}</button>)}</div>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1">{(['counter', 'phone'] as const).map(x => <button key={x} aria-pressed={source === x} onClick={() => setSource(x)} className={`rounded-lg py-1.5 text-xs font-bold ${source === x ? 'bg-surface shadow' : 'text-muted'}`}>{x === 'counter' ? 'An der Theke' : 'Am Telefon'}</button>)}</div>
        </div>
        <div className="flex-1 overflow-y-auto px-4">
          {cart.map((l, idx) => {
            const it = itemMap.get(l.itemId)!; let price = 0; try { const x = priceLine(it, l); price = x.unit_price_cents * x.quantity; } catch { /* ignore */ }
            const opts = it.groups.flatMap(g => g.options.filter(o => l.optionIds.includes(o.id)).map(o => (g.kind === 'remove' ? 'ohne ' : '') + o.name)).join(', ');
            return (
              <div key={idx} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 border-b border-dashed border-line py-2">
                <div className="flex items-center gap-1"><button className="grid h-8 w-8 place-items-center rounded-lg bg-surface-2" aria-label="Weniger" onClick={() => setCart(c => l.qty > 1 ? c.map(x => x === l ? { ...x, qty: x.qty - 1 } : x) : c.filter(x => x !== l))}><Minus size={14} /></button><span className="num w-5 text-center">{l.qty}</span><button className="grid h-8 w-8 place-items-center rounded-lg bg-surface-2" aria-label="Mehr" onClick={() => setCart(c => c.map(x => x === l ? { ...x, qty: x.qty + 1 } : x))}><Plus size={14} /></button></div>
                <div><b><span className="num mr-1 text-bad">{it.number}</span>{it.name}</b>{(opts || l.note) && <div className="text-sm text-muted">{opts}{l.note && ` · „${l.note}“`}</div>}</div>
                <span className="num">{eur(price)}</span>
              </div>
            );
          })}
          {!cart.length && <p className="py-8 text-center text-sm text-muted">Nummer eintippen oder Produkt antippen.</p>}
        </div>
        <div className="flex flex-col gap-2 border-t border-line bg-surface-2 p-4">
          {f !== 'dine_in' && <div className="grid grid-cols-2 gap-2">
            <input className="input" placeholder="Telefon" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} onBlur={onPhoneBlur} />
            <input className="input" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
          </div>}
          {regular && <p className="text-sm font-semibold text-ok">✓ {regular}</p>}
          {f === 'delivery' && <>
            <input className="input" placeholder="Straße und Hausnummer" value={street} onChange={e => setStreet(e.target.value)} />
            <select className="input" value={zoneId} onChange={e => setZoneId(e.target.value)}><option value="">Ort wählen …</option>{p.zones.map(z => <option key={z.id} value={z.id}>{z.name} (ab {eur(z.min)})</option>)}</select>
            {zone && totals && totals.minimumBase < zone.min && <p className="rounded-lg bg-warn-soft p-2 text-sm font-semibold">Mindestbestellwert {eur(zone.min)}: es fehlen {eur(zone.min - totals.minimumBase)} (ohne Getränke).</p>}
          </>}
          <input className="input" placeholder="Hinweis für Küche/Fahrer" value={note} onChange={e => setNote(e.target.value)} />
          <div className="flex flex-wrap items-center gap-1.5"><span className="text-sm text-muted">Fertig in</span>{minutes.map(m => <button key={m} className="chip min-h-9 py-1" aria-pressed={(mins ?? minutes[0]) === m} onClick={() => setMins(m)}>{m} min</button>)}</div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button className="chip min-h-9 py-1" aria-pressed={payment === 'cash'} onClick={() => setPayment('cash')}>Bar</button>
            <button className="chip min-h-9 py-1" aria-pressed={payment === 'card_on_site'} onClick={() => setPayment('card_on_site')}>Karte</button>
            <label className="ml-auto flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} className="h-5 w-5" />Schon bezahlt</label>
          </div>
          {payment === 'cash' && paid && totals && (
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-muted">Kunde gibt</span>
              {[...new Set([Math.ceil(totals.total / 500) * 500, Math.ceil(totals.total / 1000) * 1000, Math.ceil(totals.total / 2000) * 2000, 5000])].filter(v => v >= totals!.total).slice(0, 4).map(v => <button key={v} className="chip min-h-8 py-0.5 num" aria-pressed={given === v} onClick={() => setGiven(v)}>{eur(v)}</button>)}
              {given >= totals.total && <span className="ml-auto font-bold text-ok">Rückgeld {eur(given - totals.total)}</span>}
            </div>
          )}
          <div className="flex items-baseline justify-between font-bold"><span>Gesamt{totals?.fee ? ` (inkl. ${eur(totals.fee)} Lieferung)` : ''}</span><span className="num text-2xl">{totals ? eur(totals.total) : eur(0)}</span></div>
          <button className="btn btn-brand text-base" disabled={!totals || busy} onClick={submit}>{busy ? 'Wird gesendet …' : 'An Küche senden'}</button>
          {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-bad'}`}>{msg.text}</p>}
        </div>
      </aside>

      {sheet && <OptionsSheet item={sheet} onClose={() => { setSheet(null); search.current?.focus(); }} onAdd={l => { addLine(l); setSheet(null); search.current?.focus(); }} />}
    </main>
  );
}

function OptionsSheet({ item, onClose, onAdd }: { item: MenuItemFull; onClose: () => void; onAdd: (l: CartLine) => void }) {
  const [sel, setSel] = useState<string[]>(() => defaultOptionIds(item));
  const [note, setNote] = useState(''); const [err, setErr] = useState<string | null>(null);
  let unit = item.price_cents; try { unit = priceLine(item, { itemId: item.id, qty: 1, optionIds: sel }).unit_price_cents; } catch { /* incomplete */ }
  const add = () => { try { priceLine(item, { itemId: item.id, qty: 1, optionIds: sel }); onAdd({ itemId: item.id, qty: 1, optionIds: sel, note: note.trim() || undefined }); } catch (e) { setErr(e instanceof CartError ? e.message : 'Auswahl prüfen'); } };
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/50 p-4" onClick={e => e.target === e.currentTarget && onClose()} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={item.name} className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-surface">
        <div className="flex items-start justify-between gap-2 border-b border-line p-4"><div><h3 className="font-display text-xl font-extrabold"><span className="num mr-2 text-bad">{item.number}</span>{item.name}</h3>{item.description && <p className="text-sm text-muted">{item.description}</p>}</div><button className="grid h-10 w-10 place-items-center rounded-full bg-surface-2" onClick={onClose} aria-label="Schließen"><X size={18} /></button></div>
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
          {item.groups.map(g => (
            <div key={g.id}><h4 className="eyebrow mb-2">{g.name}</h4>
              <div className="flex flex-wrap gap-2">{g.options.map(o => <button key={o.id} disabled={!o.is_available} aria-pressed={sel.includes(o.id)} className={`chip ${g.kind === 'remove' ? 'neg' : ''}`}
                onClick={() => { setErr(null); setSel(v => g.kind === 'single' ? [...v.filter(id => !g.options.some(x => x.id === id)), o.id] : v.includes(o.id) ? v.filter(x => x !== o.id) : [...v, o.id]); }}>
                {g.kind === 'remove' && 'ohne '}{o.name}{o.price_cents > 0 && <small className="num opacity-75">+{eur(o.price_cents)}</small>}</button>)}</div>
            </div>
          ))}
          <input className="input" placeholder="Notiz, z. B. halb Salami" value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          {err && <p className="font-semibold text-bad">{err}</p>}
        </div>
        <div className="flex items-center gap-3 border-t border-line p-4"><span className="num text-xl font-bold">{eur(unit)}</span><button className="btn btn-brand ml-auto" onClick={add}>Auf den Bon</button></div>
      </div>
    </div>
  );
}
