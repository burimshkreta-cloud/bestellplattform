'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ShoppingBag, X, Minus, Plus, Phone, MapPin } from 'lucide-react';
import { eur } from '@/lib/money';
import { priceCart, priceLine, defaultOptionIds, CartError, type MenuItemFull, type CartLine } from '@/lib/pricing';
import { isOpenNow, closesAt, slots, type HourRow, type ClosureRow } from '@/lib/hours';

type R = {
  slug: string; name: string; street: string | null; zip: string | null; city: string | null; phone: string | null; timezone: string; logo_url: string | null;
  pickup_enabled: boolean; delivery_enabled: boolean; pay_cash: boolean; pay_card_on_site: boolean; pay_online: boolean; buffer: number; pickup_lead: number; delivery_lead: number;
};
type Zone = { id: string; name: string; min: number; fee: number };
type Mode = 'pickup' | 'delivery';
type Saved = { mode: Mode; zoneId: string; cart: CartLine[]; name: string; phone: string; email: string; street: string; zip: string; payment: string; note: string };

const fmtTime = (iso: string, tz: string) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: tz });
function fmtSlot(iso: string, tz: string) {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString('de-DE', { timeZone: tz });
  const now = new Date(); const tm = new Date(Date.now() + 86400000);
  const label = day(d) === day(now) ? 'Heute' : day(d) === day(tm) ? 'Morgen' : d.toLocaleDateString('de-DE', { weekday: 'long', timeZone: tz });
  return `${label}, ${fmtTime(iso, tz)} Uhr`;
}

export default function Shop(props: { restaurant: R; unavailable: string | null; preview?: boolean; categories: { id: string; name: string; description: string | null }[]; items: MenuItemFull[]; zones: Zone[]; hours: HourRow[]; closures: ClosureRow[] }) {
  const { restaurant: r, items, zones, hours, closures } = props;
  const router = useRouter();
  const key = `shop:${r.slug}`;
  const [s, setS] = useState<Saved>({ mode: r.pickup_enabled ? 'pickup' : 'delivery', zoneId: '', cart: [], name: '', phone: '', email: '', street: '', zip: '', payment: r.pay_cash ? 'cash' : r.pay_card_on_site ? 'card_on_site' : 'online', note: '' });
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [openItem, setOpenItem] = useState<MenuItemFull | null>(null);
  const [basket, setBasket] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [activeCat, setActiveCat] = useState(props.categories[0]?.id);

  useEffect(() => {
    try { const raw = localStorage.getItem(key); if (raw) setS(v => ({ ...v, ...JSON.parse(raw) })); } catch { /* storage blocked */ }
    setLoaded(true);
    const t = setInterval(() => setNow(new Date()), 60000);
    const refresh = setInterval(() => router.refresh(), 90000); // pick up sold-out changes
    return () => { clearInterval(t); clearInterval(refresh); };
  }, [key, router]);
  useEffect(() => { if (loaded) try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* ignore */ } }, [s, loaded, key]);

  const itemMap = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);
  // Drop cart lines whose items disappeared from the menu
  const cart = s.cart.filter(l => itemMap.has(l.itemId));
  const zone = zones.find(z => z.id === s.zoneId);
  const open = isOpenNow(now, r.timezone, s.mode, hours, closures, r.buffer);
  const until = closesAt(now, r.timezone, s.mode, hours, closures);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  let totals: ReturnType<typeof priceCart> | null = null;
  try { totals = cart.length ? priceCart(itemMap, cart, s.mode, zone?.fee ?? 0) : null; } catch { totals = null; }

  const q = query.trim().toLowerCase();
  const filtered = q ? items.filter(i => i.number.toLowerCase() === q || (i.name + ' ' + (i.description ?? '')).toLowerCase().includes(q)) : null;

  const set = (patch: Partial<Saved>) => setS(v => ({ ...v, ...patch }));
  const add = (line: CartLine) => {
    const k = (l: CartLine) => l.itemId + [...l.optionIds].sort().join() + (l.note ?? '');
    const ex = cart.find(l => k(l) === k(line));
    set({ cart: ex ? cart.map(l => (l === ex ? { ...l, qty: Math.min(50, l.qty + line.qty) } : l)) : [...cart, line] });
  };

  // Scroll spy for the category rail
  const sections = useRef<Map<string, HTMLElement>>(new Map());
  useEffect(() => {
    if (q || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActiveCat(e.target.id.slice(2)); }), { rootMargin: '-140px 0px -60% 0px' });
    sections.current.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [q, props.categories]);
  useEffect(() => { document.getElementById('rail-' + activeCat)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [activeCat]);

  return (
    <div className="min-h-full pb-32">
      <header className="gutter mx-auto max-w-3xl pt-6 pb-4">
        <div className="flex items-center gap-4">
          {r.logo_url ? <img src={r.logo_url} alt="" className="h-16 w-16 rounded-2xl object-cover" /> : <div aria-hidden className="grid h-16 w-16 place-items-center rounded-2xl bg-brand font-display text-2xl font-extrabold text-brand-ink">{r.name.slice(0, 1)}</div>}
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{r.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><MapPin size={14} />{r.street}, {r.city}</span>
              {r.phone && <span className="num inline-flex items-center gap-1"><Phone size={14} />{r.phone}</span>}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={`pill ${open ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}>{open ? `Geöffnet · ${s.mode === 'delivery' ? 'Lieferung' : 'Abholung'} bis ${until} Uhr` : 'Gerade geschlossen · Vorbestellen möglich'}</span>
        </div>
        {props.preview && <p className="mt-4 rounded-xl border border-info bg-info-soft p-3 text-sm font-semibold">Vorschau: Dieser Shop ist noch nicht offiziell live. Testbestellungen landen im Eingang des Restaurants.</p>}
        {props.unavailable && <p role="status" className="mt-4 rounded-xl border border-warn bg-warn-soft p-3 font-semibold">{props.unavailable}</p>}
        {r.pickup_enabled && r.delivery_enabled && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1" role="group" aria-label="Bestellart">
            {(['pickup', 'delivery'] as Mode[]).map(m => (
              <button key={m} onClick={() => set({ mode: m })} aria-pressed={s.mode === m} className={`min-h-11 rounded-xl font-bold ${s.mode === m ? 'bg-brand text-brand-ink' : 'text-muted'}`}>{m === 'pickup' ? 'Abholen' : 'Liefern lassen'}</button>
            ))}
          </div>
        )}
        {s.mode === 'delivery' && (
          <div className="mt-3">
            <label className="sr-only" htmlFor="zone">Lieferort</label>
            <select id="zone" className="input" value={s.zoneId} onChange={e => set({ zoneId: e.target.value })}>
              <option value="">Wohin liefern wir? Ort wählen …</option>
              {[...new Set(zones.map(z => z.min))].sort((a, b) => a - b).map(min => (
                <optgroup key={min} label={`Mindestbestellwert ${eur(min)}`}>
                  {zones.filter(z => z.min === min).map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                </optgroup>
              ))}
            </select>
            <p className="mt-1 text-sm text-muted">{zone ? `Liefergebühr ${eur(zone.fee)} · Mindestbestellwert ${eur(zone.min)} (ohne Getränke)` : 'Liefergebühr und Mindestbestellwert hängen vom Ort ab.'}</p>
          </div>
        )}
      </header>

      <nav className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur" aria-label="Kategorien">
        <div className="gutter mx-auto flex max-w-3xl flex-col gap-2 py-3">
          <label className="relative block">
            <span className="sr-only">Suchen</span>
            <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-10" placeholder="Gericht oder Nummer suchen" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
              if (e.key === 'Enter') { const hit = items.find(i => i.number.toLowerCase() === q); if (hit?.is_available) setOpenItem(hit); }
            }} />
          </label>
          {!q && (
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {props.categories.map(c => (
                <a key={c.id} id={'rail-' + c.id} href={'#c-' + c.id} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${activeCat === c.id ? 'border-fg bg-fg text-bg' : 'border-line'}`}
                  onClick={e => { e.preventDefault(); const el = sections.current.get(c.id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: 'smooth' }); }}>{c.name}</a>
              ))}
            </div>
          )}
        </div>
      </nav>

      <main className="gutter mx-auto flex max-w-3xl flex-col gap-8 py-6">
        {filtered ? (
          <section>
            <h2 className="font-display text-2xl font-extrabold">Treffer</h2>
            {filtered.length ? filtered.map(i => <ItemRow key={i.id} item={i} inCart={cart.filter(l => l.itemId === i.id).reduce((a, l) => a + l.qty, 0)} onOpen={() => setOpenItem(i)} />) : <p className="py-8 text-center text-muted">Nichts gefunden für „{query}“.</p>}
          </section>
        ) : props.categories.map(c => {
          const list = items.filter(i => i.category_id === c.id);
          if (!list.length) return null;
          return (
            <section key={c.id} id={'c-' + c.id} ref={el => { if (el) sections.current.set(c.id, el); }} className="scroll-mt-36">
              <h2 className="font-display text-2xl font-extrabold">{c.name}</h2>
              {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
              <div className="mt-2">{list.map(i => <ItemRow key={i.id} item={i} inCart={cart.filter(l => l.itemId === i.id).reduce((a, l) => a + l.qty, 0)} onOpen={() => setOpenItem(i)} />)}</div>
            </section>
          );
        })}
        <footer className="border-t border-line pt-6 text-sm text-muted">
          <p>Bitte teilen Sie uns Allergien oder Unverträglichkeiten im Hinweisfeld mit. Alle Preise inkl. MwSt.</p>
          <p className="mt-2 flex gap-4"><a className="underline" href={`/s/${r.slug}/impressum`}>Impressum</a><a className="underline" href={`/s/${r.slug}/datenschutz`}>Datenschutz</a></p>
        </footer>
      </main>

      {count > 0 && !basket && !openItem && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-bg via-bg/90 to-transparent px-4 pt-6" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}>
          <button onClick={() => setBasket(true)} className="btn btn-brand mx-auto flex w-full max-w-3xl justify-between text-base shadow-xl">
            <span className="flex items-center gap-2"><ShoppingBag size={18} /><span className="num rounded-full bg-brand-ink px-2 text-sm text-brand">{count}</span> Warenkorb ansehen</span>
            <span className="num">{totals ? eur(totals.total) : ''}</span>
          </button>
        </div>
      )}

      {openItem && <ItemSheet item={openItem} onClose={() => setOpenItem(null)} onAdd={line => { add(line); setOpenItem(null); }} />}
      {basket && (
        <BasketSheet r={r} s={s} set={set} cart={cart} itemMap={itemMap} totals={totals} zone={zone} zones={zones} open={open} hours={hours} closures={closures}
          unavailable={props.unavailable} onClose={() => setBasket(false)}
          onDone={(token, checkoutUrl) => {
            set({ cart: [], note: '' });
            if (checkoutUrl) window.location.href = checkoutUrl;
            else router.push(`/s/${r.slug}/bestellung/${token}`);
          }} />
      )}
    </div>
  );
}

function ItemRow({ item, inCart, onOpen }: { item: MenuItemFull; inCart: number; onOpen: () => void }) {
  return (
    <button onClick={onOpen} disabled={!item.is_available} className="grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 border-b border-dashed border-line py-3 text-left disabled:opacity-45">
      <span className="num pt-0.5 text-sm text-muted">{item.number}</span>
      <span className="font-bold">{inCart > 0 && <span className="num mr-1 text-brand">{inCart}×</span>}{item.name}{item.allergens.length > 0 && <sup className="ml-1 text-[10px] font-medium text-muted">{item.allergens.join(',')}</sup>}</span>
      <span className="num font-bold">{eur(item.price_cents)}</span>
      {item.description && <span className="col-start-2 text-sm text-muted">{item.description}</span>}
      <span className="col-start-3 row-start-2 justify-self-end">
        {item.is_available ? <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-brand text-lg font-extrabold text-brand-ink">+</span> : <span className="pill bg-surface-2 text-muted">Ausverkauft</span>}
      </span>
    </button>
  );
}

function Sheet({ title, sub, onClose, children, footer }: { title: string; sub?: string | null; onClose: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/55 sm:items-center" onClick={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-line bg-surface sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0"><h3 className="font-display text-2xl font-extrabold leading-tight">{title}</h3>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
          <button onClick={onClose} aria-label="Schließen" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2"><X size={18} /></button>
        </div>
        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-4">{children}</div>
        <div className="flex items-center gap-3 border-t border-line px-5 pt-3" style={{ paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))' }}>{footer}</div>
      </div>
    </div>
  );
}

function ItemSheet({ item, onClose, onAdd }: { item: MenuItemFull; onClose: () => void; onAdd: (l: CartLine) => void }) {
  const [sel, setSel] = useState<string[]>(() => defaultOptionIds(item));
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  let unit = item.price_cents;
  try { unit = priceLine(item, { itemId: item.id, qty: 1, optionIds: sel }).unit_price_cents; } catch { /* incomplete selection */ }
  const toggle = (gid: string, oid: string, single: boolean) => {
    setErr(null);
    const g = item.groups.find(x => x.id === gid)!;
    setSel(v => single ? [...v.filter(id => !g.options.some(o => o.id === id)), oid] : v.includes(oid) ? v.filter(x => x !== oid) : [...v, oid]);
  };
  return (
    <Sheet title={`${item.number} · ${item.name}`} sub={item.description} onClose={onClose}
      footer={<>
        <div className="flex items-center gap-1 rounded-xl border border-line p-1">
          <button className="grid h-9 w-9 place-items-center rounded-lg bg-surface-2" onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Weniger"><Minus size={16} /></button>
          <span className="num w-7 text-center">{qty}</span>
          <button className="grid h-9 w-9 place-items-center rounded-lg bg-surface-2" onClick={() => setQty(q => Math.min(50, q + 1))} aria-label="Mehr"><Plus size={16} /></button>
        </div>
        <button className="btn btn-brand flex-1 justify-between text-base" onClick={() => {
          try { priceLine(item, { itemId: item.id, qty, optionIds: sel }); onAdd({ itemId: item.id, qty, optionIds: sel, note: note.trim() || undefined }); }
          catch (e) { setErr(e instanceof CartError ? e.message : 'Bitte Auswahl prüfen.'); }
        }}><span>Hinzufügen</span><span className="num">{eur(unit * qty)}</span></button>
      </>}>
      {item.groups.map(g => (
        <div key={g.id}>
          <h4 className="eyebrow mb-2">{g.name}{g.min_select > 0 && ' · Pflicht'}{g.free_selections > 0 && ` · ${g.free_selections} inklusive`}</h4>
          <div className="flex flex-wrap gap-2">
            {g.options.map(o => (
              <button key={o.id} disabled={!o.is_available} aria-pressed={sel.includes(o.id)} onClick={() => toggle(g.id, o.id, g.kind === 'single')} className={`chip ${g.kind === 'remove' ? 'neg' : ''} disabled:opacity-40`}>
                {g.kind === 'remove' && 'ohne '}{o.name}{o.price_cents > 0 && <small className="num opacity-75">+{eur(o.price_cents)}</small>}
              </button>
            ))}
          </div>
        </div>
      ))}
      <label className="flex flex-col gap-1"><span className="label">Wunsch zum Gericht (optional)</span><input className="input" maxLength={140} value={note} onChange={e => setNote(e.target.value)} placeholder="z. B. gut durch, Soße extra" /></label>
      {err && <p className="font-semibold text-bad" role="alert">{err}</p>}
    </Sheet>
  );
}

function BasketSheet(p: {
  r: R; s: Saved; set: (x: Partial<Saved>) => void; cart: CartLine[]; itemMap: Map<string, MenuItemFull>; totals: ReturnType<typeof priceCart> | null;
  zone?: Zone; zones: Zone[]; open: boolean; hours: HourRow[]; closures: ClosureRow[]; unavailable: string | null; onClose: () => void; onDone: (token: string, checkoutUrl: string | null) => void;
}) {
  const { r, s, set, cart, itemMap, totals, zone } = p;
  const [when, setWhen] = useState<string>(p.open ? 'asap' : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const idem = useRef(crypto.randomUUID());
  const slotList = useMemo(() => slots(new Date(), r.timezone, s.mode, p.hours, p.closures, s.mode === 'delivery' ? r.delivery_lead : r.pickup_lead), [r, s.mode, p.hours, p.closures]);
  useEffect(() => { if (!p.open && (!when || when === 'asap')) setWhen(slotList[0] ?? ''); }, [p.open, slotList, when]);
  const methods = [r.pay_cash && ['cash', 'Bar'], r.pay_card_on_site && ['card_on_site', 'Karte vor Ort'], r.pay_online && ['online', 'Online bezahlen']].filter(Boolean) as [string, string][];
  const missing = zone && totals && totals.minimumBase < zone.min ? zone.min - totals.minimumBase : 0;
  const lineTotal = (l: CartLine) => { try { const x = priceLine(itemMap.get(l.itemId)!, l); return x.unit_price_cents * x.quantity; } catch { return 0; } };
  const optText = (l: CartLine) => { const it = itemMap.get(l.itemId)!; return it.groups.flatMap(g => g.options.filter(o => l.optionIds.includes(o.id)).map(o => (g.kind === 'remove' ? 'ohne ' : '') + o.name)).join(', '); };

  async function submit() {
    setErr(null);
    if (p.unavailable) return setErr(p.unavailable);
    if (!when) return setErr('Bitte eine Uhrzeit wählen.');
    setBusy(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: r.slug, fulfillment: s.mode, cart, when, payment: s.payment, note: s.note || undefined, idempotencyKey: idem.current,
          customer: { name: s.name, phone: s.phone, email: s.email || '' },
          delivery: s.mode === 'delivery' ? { street: s.street, zip: s.zip || undefined, zoneId: s.zoneId || null } : undefined,
          website: (document.getElementById('website') as HTMLInputElement | null)?.value || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setErr(data.error ?? 'Die Bestellung konnte nicht gesendet werden.'); setBusy(false); return; }
      p.onDone(data.token, data.checkoutUrl);
    } catch {
      setErr('Keine Verbindung. Bitte prüfen Sie Ihr Internet und versuchen Sie es erneut.'); setBusy(false);
    }
  }

  return (
    <Sheet title="Ihre Bestellung" sub={s.mode === 'delivery' ? `Lieferung${zone ? ' nach ' + zone.name : ''}` : `Abholung · ${r.street}, ${r.city}`} onClose={p.onClose}
      footer={<button disabled={busy || !cart.length} onClick={submit} className="btn btn-brand flex-1 justify-between text-base">
        <span>{busy ? 'Wird gesendet …' : s.payment === 'online' ? 'Zahlungspflichtig bestellen und bezahlen' : 'Zahlungspflichtig bestellen'}</span><span className="num">{totals ? eur(totals.total) : ''}</span>
      </button>}>
      <div>
        {cart.map((l, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-dashed border-line py-3">
            <div className="font-bold"><span className="num mr-1 font-medium text-muted">{itemMap.get(l.itemId)!.number}</span>{itemMap.get(l.itemId)!.name}</div>
            <div className="num">{eur(lineTotal(l))}</div>
            <div className="text-sm text-muted">{optText(l)}{l.note && ` · „${l.note}“`}</div>
            <div className="flex items-center gap-1 justify-self-end">
              <button className="grid h-8 w-8 place-items-center rounded-lg bg-surface-2" aria-label="Weniger" onClick={() => set({ cart: l.qty > 1 ? cart.map(x => x === l ? { ...x, qty: x.qty - 1 } : x) : cart.filter(x => x !== l) })}><Minus size={14} /></button>
              <span className="num w-6 text-center">{l.qty}</span>
              <button className="grid h-8 w-8 place-items-center rounded-lg bg-surface-2" aria-label="Mehr" onClick={() => set({ cart: cart.map(x => x === l ? { ...x, qty: Math.min(50, x.qty + 1) } : x) })}><Plus size={14} /></button>
            </div>
          </div>
        ))}
        {!cart.length && <p className="py-6 text-center text-muted">Noch nichts ausgewählt.</p>}
      </div>
      {totals && (
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between"><span>Zwischensumme</span><span className="num">{eur(totals.subtotal)}</span></div>
          {totals.fee > 0 && <div className="flex justify-between"><span>Liefergebühr</span><span className="num">{eur(totals.fee)}</span></div>}
          <div className="flex justify-between text-lg font-extrabold"><span>Gesamt</span><span className="num">{eur(totals.total)}</span></div>
        </div>
      )}
      {r.pickup_enabled && r.delivery_enabled && (
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line p-1" role="group" aria-label="Bestellart">
          {(['pickup', 'delivery'] as Mode[]).map(m => <button key={m} aria-pressed={s.mode === m} onClick={() => set({ mode: m })} className={`min-h-11 rounded-xl font-bold ${s.mode === m ? 'bg-brand text-brand-ink' : 'text-muted'}`}>{m === 'pickup' ? 'Abholen' : 'Liefern lassen'}</button>)}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1"><span className="label">Name</span><input className="input" autoComplete="name" value={s.name} onChange={e => set({ name: e.target.value })} /></label>
        <label className="flex flex-col gap-1"><span className="label">Telefon (für Rückfragen)</span><input className="input" inputMode="tel" autoComplete="tel" value={s.phone} onChange={e => set({ phone: e.target.value })} /></label>
        <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">E-Mail für die Bestätigung (optional)</span><input className="input" type="email" autoComplete="email" value={s.email} onChange={e => set({ email: e.target.value })} /></label>
        {s.mode === 'delivery' && <>
          <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Straße und Hausnummer</span><input className="input" autoComplete="street-address" value={s.street} onChange={e => set({ street: e.target.value })} /></label>
          <label className="flex flex-col gap-1"><span className="label">Ort</span>
            <select className="input" value={s.zoneId} onChange={e => set({ zoneId: e.target.value })}>
              <option value="">Ort wählen …</option>
              {p.zones.map(z => <option key={z.id} value={z.id}>{z.name} (ab {eur(z.min)})</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1"><span className="label">PLZ (optional)</span><input className="input" inputMode="numeric" autoComplete="postal-code" value={s.zip} onChange={e => set({ zip: e.target.value })} /></label>
        </>}
        <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Wann?</span>
          <select className="input" value={when} onChange={e => setWhen(e.target.value)}>
            {p.open && <option value="asap">So schnell wie möglich</option>}
            {slotList.map(t => <option key={t} value={t}>{fmtSlot(t, r.timezone)}</option>)}
          </select>
        </label>
      </div>
      <div>
        <span className="label">Zahlung</span>
        <div className="mt-1 flex flex-wrap gap-2">{methods.map(([k, label]) => <button key={k} className="chip" aria-pressed={s.payment === k} onClick={() => set({ payment: k })}>{label}</button>)}</div>
        <p className="mt-1 text-xs text-muted">{s.payment === 'online' ? 'Sie werden zur sicheren Zahlung weitergeleitet (Karte, Apple Pay, Google Pay).' : `Bezahlt wird bei ${s.mode === 'delivery' ? 'der Lieferung' : 'der Abholung'}.`}</p>
      </div>
      <label className="flex flex-col gap-1"><span className="label">Hinweis (Allergien, Klingel, Etage …)</span><textarea className="input min-h-20" maxLength={400} value={s.note} onChange={e => set({ note: e.target.value })} /></label>
      <input id="website" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {missing > 0 && <p className="rounded-xl border border-warn bg-warn-soft p-3 text-sm font-semibold">Noch {eur(missing)} bis zum Mindestbestellwert für {zone!.name} (ohne Getränke).</p>}
      {err && <p role="alert" className="rounded-xl border border-bad bg-bad-soft p-3 text-sm font-semibold">{err}</p>}
      <p className="text-xs text-muted">Mit dem Absenden bestellen Sie zahlungspflichtig bei {r.name}. <a className="underline" href={`/s/${r.slug}/datenschutz`}>Datenschutz</a></p>
    </Sheet>
  );
}
