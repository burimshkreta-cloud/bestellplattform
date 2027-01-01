'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ShoppingBag, X, Minus, Plus, Phone, MapPin, Clock, Bike, Store, Flame } from 'lucide-react';
import { eur } from '@/lib/money';
import { priceCart, priceLine, defaultOptionIds, drinkInfo, CartError, type MenuItemFull, type CartLine, type Totals } from '@/lib/pricing';
import ShopFooter, { type FooterInfo } from './ShopFooter';
import { isOpenNow, closesAt, slots, windowsFor, zoned, type HourRow, type ClosureRow } from '@/lib/hours';

type R = {
  slug: string; name: string; street: string | null; zip: string | null; city: string | null; phone: string | null; timezone: string; logo_url: string | null;
  pickup_enabled: boolean; delivery_enabled: boolean; pay_cash: boolean; pay_card_on_site: boolean; pay_online: boolean; buffer: number;
  pickup_lead: number; delivery_lead: number; pickup_minutes?: number[]; delivery_minutes?: number[];
};
type Zone = { id: string; name: string; min: number; fee: number; zips?: string[] };
type Mode = 'pickup' | 'delivery';
type Saved = { mode: Mode; zoneId: string; cart: CartLine[]; name: string; phone: string; email: string; street: string; zip: string; payment: string; note: string };

const POPULAR = '__beliebt';
const fmtTime = (iso: string, tz: string) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: tz });
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function fmtSlot(iso: string, tz: string) {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString('de-DE', { timeZone: tz });
  const now = new Date(); const tm = new Date(Date.now() + 86400000);
  const label = day(d) === day(now) ? 'Heute' : day(d) === day(tm) ? 'Morgen' : d.toLocaleDateString('de-DE', { weekday: 'long', timeZone: tz });
  return `${label}, ${fmtTime(iso, tz)} Uhr`;
}
/** "30–45 Min." from the restaurant's promise times. */
function eta(list: number[] | undefined, lead: number, approx: boolean) {
  const a = list?.[0] ?? lead; const b = list?.[1];
  return approx || !b ? `ca. ${a} Min.` : `${a}–${b} Min.`;
}
const lineKey = (l: CartLine) => l.itemId + [...l.optionIds].sort().join() + (l.note ?? '');

export default function Shop(props: { restaurant: R; footer?: FooterInfo; unavailable: string | null; preview?: boolean; categories: { id: string; name: string; description: string | null }[]; items: MenuItemFull[]; zones: Zone[]; hours: HourRow[]; closures: ClosureRow[] }) {
  const { restaurant: r, items, zones, hours, closures } = props;
  const router = useRouter();
  const key = `shop:${r.slug}`;
  const [s, setS] = useState<Saved>({ mode: r.pickup_enabled ? 'pickup' : 'delivery', zoneId: '', cart: [], name: '', phone: '', email: '', street: '', zip: '', payment: r.pay_cash ? 'cash' : r.pay_card_on_site ? 'card_on_site' : 'online', note: '' });
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [openItem, setOpenItem] = useState<MenuItemFull | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const popular = useMemo(() => items.filter(i => i.is_popular), [items]);
  const cats = useMemo(() => [...(popular.length ? [{ id: POPULAR, name: 'Beliebt', description: null }] : []), ...props.categories], [popular.length, props.categories]);
  const [activeCat, setActiveCat] = useState(cats[0]?.id);

  useEffect(() => {
    try { const raw = localStorage.getItem(key); if (raw) setS(v => ({ ...v, ...JSON.parse(raw) })); } catch { /* storage blocked */ }
    setLoaded(true);
    const t = setInterval(() => setNow(new Date()), 60000);
    const refresh = setInterval(() => router.refresh(), 90000); // pick up sold-out changes
    return () => { clearInterval(t); clearInterval(refresh); };
  }, [key, router]);
  useEffect(() => { if (loaded) try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* ignore */ } }, [s, loaded, key]);

  const itemMap = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);
  const cart = s.cart.filter(l => itemMap.has(l.itemId)); // drop lines whose items left the menu
  const zone = zones.find(z => z.id === s.zoneId);
  const open = isOpenNow(now, r.timezone, s.mode, hours, closures, r.buffer);
  const until = closesAt(now, r.timezone, s.mode, hours, closures);
  const today = windowsFor(zoned(now, r.timezone).ymd, s.mode, hours, closures);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  let totals: Totals | null = null;
  try { totals = cart.length ? priceCart(itemMap, cart, s.mode, zone?.fee ?? 0) : null; } catch { totals = null; }

  const q = query.trim().toLowerCase();
  const filtered = q ? items.filter(i => i.number.toLowerCase() === q || (i.name + ' ' + (i.description ?? '')).toLowerCase().includes(q)) : null;

  const set = (patch: Partial<Saved>) => setS(v => ({ ...v, ...patch }));
  const add = (line: CartLine) => {
    const ex = cart.find(l => lineKey(l) === lineKey(line));
    set({ cart: ex ? cart.map(l => (l === ex ? { ...l, qty: Math.min(50, l.qty + line.qty) } : l)) : [...cart, line] });
  };
  /** +1/−1 on the plain line of a dish without options (one-tap add on the card). */
  const bump = (item: MenuItemFull, d: 1 | -1) => {
    const plain = cart.find(l => l.itemId === item.id && !l.optionIds.length && !l.note);
    if (d === 1) return plain ? set({ cart: cart.map(l => l === plain ? { ...l, qty: Math.min(50, l.qty + 1) } : l) }) : add({ itemId: item.id, qty: 1, optionIds: [] });
    if (!plain) return;
    set({ cart: plain.qty > 1 ? cart.map(l => l === plain ? { ...l, qty: l.qty - 1 } : l) : cart.filter(l => l !== plain) });
  };
  const qtyOf = (id: string) => cart.filter(l => l.itemId === id).reduce((a, l) => a + l.qty, 0);

  // Scroll spy for the category rail
  const sections = useRef<Map<string, HTMLElement>>(new Map());
  useEffect(() => {
    if (q || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActiveCat(e.target.id.slice(2)); }), { rootMargin: '-140px 0px -60% 0px' });
    sections.current.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [q, cats]);
  useEffect(() => { document.getElementById('rail-' + activeCat)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [activeCat]);
  const jump = (id: string) => { const el = sections.current.get(id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' }); };

  const card = (i: MenuItemFull) => <ItemCard key={i.id} item={i} qty={qtyOf(i.id)} onOpen={() => setOpenItem(i)} onBump={d => bump(i, d)} />;

  return (
    <div id="top" className={`min-h-full ${count > 0 ? "pb-24" : ""} lg:pb-0`}>
      <div className="border-b border-line bg-surface text-sm">
        <div className="gutter mx-auto flex max-w-6xl items-center gap-3 py-2">
          <Clock size={15} className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1 truncate">{today.length
            ? <><span className="hidden sm:inline">Online-Bestellung </span>Heute {today.map(([a, b]) => `${hhmm(a)}–${hhmm(b)}`).join(', ')} Uhr{open ? '' : ' · geschlossen'}</>
            : 'Heute keine Online-Bestellung · Vorbestellen möglich'}</span>
          {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="num inline-flex shrink-0 items-center gap-1 font-semibold"><Phone size={14} />{r.phone}</a>}
        </div>
      </div>

      <header className="gutter mx-auto max-w-6xl pt-6 pb-2">
        <div className="flex items-center gap-4">
          {r.logo_url ? <img src={r.logo_url} alt="" className="h-16 w-16 rounded-2xl object-cover" /> : <div aria-hidden className="grid h-16 w-16 place-items-center rounded-2xl bg-brand font-display text-2xl font-extrabold text-brand-ink">{r.name.slice(0, 1)}</div>}
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{r.name}</h1>
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted"><MapPin size={14} />{r.street}, {r.zip} {r.city}</p>
          </div>
        </div>
        {props.preview && <p className="mt-4 rounded-xl border border-info bg-info-soft p-3 text-sm font-semibold">Vorschau: Dieser Shop ist noch nicht offiziell live. Testbestellungen landen im Eingang des Restaurants.</p>}
        {props.unavailable && <p role="status" className="mt-4 rounded-xl border border-warn bg-warn-soft p-3 font-semibold">{props.unavailable}</p>}

        <div className={`mt-5 grid gap-2 ${r.pickup_enabled && r.delivery_enabled ? 'grid-cols-2' : 'grid-cols-1'} sm:max-w-xl`} role="group" aria-label="Bestellart">
          {r.delivery_enabled && <ModeButton active={s.mode === 'delivery'} onClick={() => set({ mode: 'delivery' })} icon={<Bike size={18} />} title="Lieferung" sub={eta(r.delivery_minutes, r.delivery_lead, false)} />}
          {r.pickup_enabled && <ModeButton active={s.mode === 'pickup'} onClick={() => set({ mode: 'pickup' })} icon={<Store size={18} />} title="Abholung" sub={eta(r.pickup_minutes, r.pickup_lead, true)} />}
        </div>
        {s.mode === 'delivery' && <ZoneFinder zones={zones} s={s} set={set} zone={zone} />}
        {s.mode === 'pickup' && <p className="mt-3 text-sm text-muted">{open ? `Abholung bis ${until} Uhr` : 'Gerade geschlossen · Sie können für später vorbestellen.'} · {r.street}, {r.city}</p>}
      </header>

      <nav className="sticky top-0 z-10 mt-4 border-y border-line bg-bg/95 backdrop-blur" aria-label="Kategorien">
        <div className="gutter mx-auto flex max-w-6xl items-center gap-2 py-2.5">
          {searching ? (
            <label className="relative block flex-1">
              <span className="sr-only">Suchen</span>
              <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input autoFocus className="input pl-10" placeholder="Gericht oder Nummer suchen" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
                if (e.key === 'Enter') { const hit = items.find(i => i.number.toLowerCase() === q); if (hit?.is_available) setOpenItem(hit); }
                if (e.key === 'Escape') { setQuery(''); setSearching(false); }
              }} />
            </label>
          ) : (
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none]">
              {cats.map(c => (
                <a key={c.id} id={'rail-' + c.id} href={'#c-' + c.id} onClick={e => { e.preventDefault(); jump(c.id); }}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm font-bold whitespace-nowrap ${activeCat === c.id ? 'border-brand bg-brand text-brand-ink' : 'border-line'}`}>
                  {c.id === POPULAR && <Flame size={14} />}{c.name}</a>
              ))}
            </div>
          )}
          <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line" aria-label={searching ? 'Suche schließen' : 'Suchen'} onClick={() => { setSearching(v => !v); setQuery(''); }}>{searching ? <X size={18} /> : <Search size={18} />}</button>
        </div>
      </nav>

      <div className="gutter mx-auto grid max-w-6xl gap-8 py-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <main className="flex min-w-0 flex-col gap-10">
          {filtered ? (
            <section>
              <h2 className="font-display text-2xl font-extrabold">Treffer</h2>
              {filtered.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{filtered.map(card)}</div> : <p className="py-8 text-center text-muted">Nichts gefunden für „{query}“.</p>}
            </section>
          ) : cats.map(c => {
            const list = c.id === POPULAR ? popular : items.filter(i => i.category_id === c.id);
            if (!list.length) return null;
            return (
              <section key={c.id} id={'c-' + c.id} ref={el => { if (el) sections.current.set(c.id, el); }} className="scroll-mt-32">
                <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold">{c.id === POPULAR && <Flame size={20} className="text-brand" />}{c.name}</h2>
                {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">{list.map(card)}</div>
              </section>
            );
          })}
        </main>

        <aside className="hidden lg:block">
          <div className="card sticky top-20 flex flex-col gap-3 p-4">
            <h2 className="font-display text-xl font-extrabold">Ihre Bestellung</h2>
            {cart.length ? <>
              <CartLines cart={cart} itemMap={itemMap} set={set} compact />
              <TotalsBox totals={totals} mode={s.mode} zone={zone} />
              <MinimumHint totals={totals} zone={zone} />
              <button className="btn btn-brand justify-between text-base" onClick={() => setCheckout(true)}><span>Weiter</span><span className="num">{totals ? eur(totals.total) : ''}</span></button>
            </> : <p className="text-sm text-muted">Noch leer. Tippen Sie bei einem Gericht auf das Plus.</p>}
          </div>
        </aside>
      </div>

      {props.footer && <ShopFooter r={props.footer} hours={hours} />}

      {count > 0 && !checkout && !openItem && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-bg via-bg/90 to-transparent px-4 pt-6 lg:hidden" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}>
          <button onClick={() => setCheckout(true)} className="btn btn-brand mx-auto flex w-full max-w-3xl justify-between text-base shadow-xl">
            <span className="flex items-center gap-2"><ShoppingBag size={18} /><span className="num rounded-full bg-brand-ink px-2 text-sm text-brand">{count}</span> Warenkorb ansehen</span>
            <span className="num">{totals ? eur(totals.total) : ''}</span>
          </button>
        </div>
      )}

      {openItem && <ItemSheet item={openItem} onClose={() => setOpenItem(null)} onAdd={line => { add(line); setOpenItem(null); }} />}
      {checkout && (
        <CheckoutSheet r={r} s={s} set={set} cart={cart} itemMap={itemMap} totals={totals} zone={zone} zones={zones} open={open} hours={hours} closures={closures}
          unavailable={props.unavailable} onClose={() => setCheckout(false)}
          onDone={(token, checkoutUrl) => {
            set({ cart: [], note: '' });
            if (checkoutUrl) window.location.href = checkoutUrl;
            else router.push(`/s/${r.slug}/bestellung/${token}`);
          }} />
      )}
    </div>
  );
}

function ModeButton({ active, onClick, icon, title, sub }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 px-3 py-2 transition ${active ? 'border-brand bg-brand text-brand-ink' : 'border-line bg-surface'}`}>
      <span className="flex items-center gap-2 font-display text-lg font-extrabold uppercase tracking-wide">{icon}{title}</span>
      <span className={`text-sm ${active ? 'opacity-80' : 'text-muted'}`}>{sub}</span>
    </button>
  );
}

/** Postcode first: finds the delivery zone(s) for a PLZ, with the full list as fallback. */
function ZoneFinder({ zones, s, set, zone }: { zones: Zone[]; s: Saved; set: (x: Partial<Saved>) => void; zone?: Zone }) {
  const hasZips = zones.some(z => z.zips?.length);
  const [list, setList] = useState(!hasZips);
  const [town, setTown] = useState<string | null>(null);
  const plz = s.zip.replace(/\D/g, '');
  const matches = plz.length === 5 ? zones.filter(z => z.zips?.includes(plz)) : [];
  const matchIds = matches.map(m => m.id).join();
  useEffect(() => {
    if (list) return;
    const ids = matchIds ? matchIds.split(',') : [];
    if (ids.length === 1 && s.zoneId !== ids[0]) set({ zoneId: ids[0] });
    else if (ids.length !== 1 && s.zoneId && !ids.includes(s.zoneId)) set({ zoneId: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchIds, list, s.zoneId]);
  // Name the town when we do not deliver there ("Nach 50667 Köln liefern wir leider nicht")
  useEffect(() => {
    setTown(null);
    if (plz.length !== 5 || matchIds || list) return;
    const c = new AbortController();
    fetch(`/api/plz/${plz}`, { signal: c.signal }).then(r => r.json()).then(d => setTown(d.names?.[0] ?? null)).catch(() => {});
    return () => c.abort();
  }, [plz, matchIds, list]);
  return (
    <div className="mt-3 flex flex-col gap-2 sm:max-w-xl">
      {!list && (
        <div className="flex flex-wrap items-center gap-3">
          <input className="input num w-40 text-lg" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="Postleitzahl" value={s.zip} onChange={e => set({ zip: e.target.value.replace(/\D/g, '').slice(0, 5) })} aria-label="Postleitzahl" />
          {!zone && <span className="min-w-48 flex-1 text-sm text-muted">Mit Ihrer Postleitzahl sehen Sie Mindestwert und Lieferkosten.</span>}
          {zone && <span className="min-w-48 flex-1 font-bold">{zone.name}: ab {eur(zone.min)}, Lieferung {zone.fee ? eur(zone.fee) : 'kostenlos'}</span>}
        </div>
      )}
      {(list || matches.length > 1) && (
        <select className="input" value={s.zoneId} onChange={e => set({ zoneId: e.target.value })} aria-label="Lieferort">
          <option value="">{list ? 'Wohin liefern wir? Ort wählen …' : `Welcher Ort in ${plz}?`}</option>
          {(list ? zones : matches).map(z => <option key={z.id} value={z.id}>{z.name}: ab {eur(z.min)}, Lieferung {z.fee ? eur(z.fee) : 'kostenlos'}</option>)}
        </select>
      )}
      {list && zone && <p className="font-bold">{zone.name}: ab {eur(zone.min)}, Lieferung {zone.fee ? eur(zone.fee) : 'kostenlos'}</p>}
      {plz.length === 5 && !matches.length && !list && <p className="text-sm font-semibold text-bad">Nach {plz}{town ? ` ${town}` : ''} liefern wir leider nicht. Abholung ist möglich.</p>}
      {hasZips && <button className="self-start text-sm text-muted underline" onClick={() => setList(v => !v)}>{list ? 'Mit Postleitzahl suchen' : 'Ort aus der Liste wählen'}</button>}
    </div>
  );
}

function ItemCard({ item, qty, onOpen, onBump }: { item: MenuItemFull; qty: number; onOpen: () => void; onBump: (d: 1 | -1) => void }) {
  const simple = item.groups.length === 0;
  const info = drinkInfo(item);
  return (
    <article className={`flex flex-col overflow-hidden rounded-2xl border bg-surface ${qty > 0 ? 'border-brand' : 'border-line'} ${item.is_available ? '' : 'opacity-50'}`}>
      <button onClick={onOpen} disabled={!item.is_available} className="flex flex-1 gap-3 p-4 text-left">
        <div className="min-w-0 flex-1">
          <h3 className="font-bold leading-snug"><span className="num mr-1.5 text-sm font-semibold text-muted">{item.number}</span>{item.name}
            {item.allergens.length > 0 && <sup className="ml-1 text-[10px] font-medium text-muted">{item.allergens.join(',')}</sup>}</h3>
          {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
          {info && <p className="mt-1 text-xs text-muted">{info}</p>}
        </div>
        {item.image_url && <img src={item.image_url} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover" />}
      </button>
      <div className="flex items-center justify-between gap-2 border-t border-line bg-surface-2 px-4 py-2">
        <span className="num font-extrabold">{item.groups.some(g => g.kind === 'single' && g.options.some(o => o.price_cents > 0)) ? 'ab ' : ''}{eur(item.price_cents)}</span>
        {!item.is_available ? <span className="pill bg-surface text-muted">Ausverkauft</span>
          : simple && qty > 0 ? (
            <span className="flex items-center gap-1">
              <button className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface" aria-label={`${item.name}: eins weniger`} onClick={() => onBump(-1)}><Minus size={16} /></button>
              <span className="num w-7 text-center font-bold">{qty}</span>
              <button className="grid h-9 w-9 place-items-center rounded-full bg-brand text-brand-ink" aria-label={`${item.name}: eins mehr`} onClick={() => onBump(1)}><Plus size={16} /></button>
            </span>
          ) : (
            <span className="flex items-center gap-2">
              {qty > 0 && <span className="num text-sm font-bold text-brand">{qty}× im Korb</span>}
              <button className="grid h-9 w-9 place-items-center rounded-full bg-brand text-brand-ink" aria-label={`${item.name} hinzufügen`} onClick={() => simple ? onBump(1) : onOpen()}><Plus size={18} /></button>
            </span>
          )}
      </div>
    </article>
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
  const info = drinkInfo(item);
  const toggle = (gid: string, oid: string, single: boolean) => {
    setErr(null);
    const g = item.groups.find(x => x.id === gid)!;
    setSel(v => single ? [...v.filter(id => !g.options.some(o => o.id === id)), oid] : v.includes(oid) ? v.filter(x => x !== oid) : [...v, oid]);
  };
  return (
    <Sheet title={`${item.number} · ${item.name}`} sub={[item.description, info].filter(Boolean).join(' · ') || null} onClose={onClose}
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
      {item.image_url && <img src={item.image_url} alt="" className="max-h-56 w-full rounded-2xl object-cover" />}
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
      {item.allergens.length > 0 && <p className="text-xs text-muted">Allergene: {item.allergens.join(', ')}{item.additives.length > 0 && ` · Zusatzstoffe: ${item.additives.join(', ')}`}</p>}
      <label className="flex flex-col gap-1"><span className="label">Wunsch zum Gericht (optional)</span><input className="input" maxLength={140} value={note} onChange={e => setNote(e.target.value)} placeholder="z. B. gut durch, Soße extra" /></label>
      {err && <p className="font-semibold text-bad" role="alert">{err}</p>}
    </Sheet>
  );
}

function CartLines({ cart, itemMap, set, compact }: { cart: CartLine[]; itemMap: Map<string, MenuItemFull>; set: (x: Partial<Saved>) => void; compact?: boolean }) {
  const lineTotal = (l: CartLine) => { try { const x = priceLine(itemMap.get(l.itemId)!, l); return x.unit_price_cents * x.quantity; } catch { return 0; } };
  const optText = (l: CartLine) => { const it = itemMap.get(l.itemId)!; return it.groups.flatMap(g => g.options.filter(o => l.optionIds.includes(o.id)).map(o => (g.kind === 'remove' ? 'ohne ' : '') + o.name)).join(', '); };
  return (
    <div className={compact ? 'max-h-[45vh] overflow-y-auto' : ''}>
      {cart.map(l => {
        const it = itemMap.get(l.itemId)!;
        return (
          <div key={lineKey(l)} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-dashed border-line py-2.5">
            <div className="text-sm font-bold"><span className="num mr-1 font-medium text-muted">{it.number}</span>{it.name}</div>
            <div className="num text-sm">{eur(lineTotal(l))}</div>
            <div className="text-xs text-muted">{optText(l)}{l.note && ` · „${l.note}“`}{it.deposit_cents > 0 && `${optText(l) || l.note ? ' · ' : ''}zzgl. ${eur(it.deposit_cents * l.qty)} Pfand`}</div>
            <div className="flex items-center gap-1 justify-self-end">
              <button className="grid h-8 w-8 place-items-center rounded-full border border-line" aria-label="Weniger" onClick={() => set({ cart: l.qty > 1 ? cart.map(x => x === l ? { ...x, qty: x.qty - 1 } : x) : cart.filter(x => x !== l) })}><Minus size={14} /></button>
              <span className="num w-6 text-center text-sm">{l.qty}</span>
              <button className="grid h-8 w-8 place-items-center rounded-full border border-line" aria-label="Mehr" onClick={() => set({ cart: cart.map(x => x === l ? { ...x, qty: Math.min(50, x.qty + 1) } : x) })}><Plus size={14} /></button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TotalsBox({ totals, mode, zone }: { totals: Totals | null; mode: Mode; zone?: Zone }) {
  if (!totals) return null;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex justify-between"><span>Zwischensumme</span><span className="num">{eur(totals.subtotal)}</span></div>
      {totals.deposit > 0 && <div className="flex justify-between"><span>Pfand</span><span className="num">{eur(totals.deposit)}</span></div>}
      {mode === 'delivery' && <div className="flex justify-between"><span>Lieferung</span><span className="num">{zone ? (totals.fee ? eur(totals.fee) : 'kostenlos') : 'Ort wählen'}</span></div>}
      <div className="mt-1 flex items-baseline justify-between text-lg font-extrabold"><span>Gesamt <small className="text-xs font-medium text-muted">inkl. MwSt.</small></span><span className="num">{eur(totals.total)}</span></div>
    </div>
  );
}

function MinimumHint({ totals, zone }: { totals: Totals | null; zone?: Zone }) {
  const missing = zone && totals && totals.minimumBase < zone.min ? zone.min - totals.minimumBase : 0;
  return missing > 0 ? <p className="rounded-xl border border-warn bg-warn-soft p-3 text-sm font-semibold">Noch {eur(missing)} bis zum Mindestbestellwert für {zone!.name} (ohne Getränke und Pfand).</p> : null;
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="flex items-center gap-2 font-display text-lg font-extrabold"><span className="num grid h-7 w-7 place-items-center rounded-full bg-brand text-sm text-brand-ink">{n}</span>{title}</h4>
      {children}
    </section>
  );
}

function CheckoutSheet(p: {
  r: R; s: Saved; set: (x: Partial<Saved>) => void; cart: CartLine[]; itemMap: Map<string, MenuItemFull>; totals: Totals | null;
  zone?: Zone; zones: Zone[]; open: boolean; hours: HourRow[]; closures: ClosureRow[]; unavailable: string | null; onClose: () => void; onDone: (token: string, checkoutUrl: string | null) => void;
}) {
  const { r, s, set, cart, itemMap, totals, zone } = p;
  const [when, setWhen] = useState<string>(p.open ? 'asap' : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const idem = useRef(crypto.randomUUID());
  const slotList = useMemo(() => slots(new Date(), r.timezone, s.mode, p.hours, p.closures, s.mode === 'delivery' ? r.delivery_lead : r.pickup_lead), [r, s.mode, p.hours, p.closures]);
  useEffect(() => { if (!p.open && (!when || when === 'asap')) setWhen(slotList[0] ?? ''); }, [p.open, slotList, when]);
  const methods = [r.pay_cash && ['cash', 'Bar', s.mode === 'delivery' ? 'bei der Lieferung' : 'bei der Abholung'], r.pay_card_on_site && ['card_on_site', 'Karte', s.mode === 'delivery' ? 'beim Fahrer' : 'im Restaurant'], r.pay_online && ['online', 'Online', 'jetzt, z. B. mit Karte oder Apple Pay']].filter(Boolean) as [string, string, string][];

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
      <Step n={1} title="Ihre Auswahl">
        {cart.length ? <CartLines cart={cart} itemMap={itemMap} set={set} /> : <p className="py-4 text-center text-muted">Noch nichts ausgewählt.</p>}
        <button className="self-start text-sm font-semibold underline" onClick={p.onClose}>Weiter aussuchen</button>
      </Step>

      <Step n={2} title="Lieferung oder Abholung">
        {r.pickup_enabled && r.delivery_enabled && (
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Bestellart">
            <ModeButton active={s.mode === 'delivery'} onClick={() => set({ mode: 'delivery' })} icon={<Bike size={16} />} title="Lieferung" sub={eta(r.delivery_minutes, r.delivery_lead, false)} />
            <ModeButton active={s.mode === 'pickup'} onClick={() => set({ mode: 'pickup' })} icon={<Store size={16} />} title="Abholung" sub={eta(r.pickup_minutes, r.pickup_lead, true)} />
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {s.mode === 'delivery' && <>
            <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Straße und Hausnummer</span><input className="input" autoComplete="street-address" value={s.street} onChange={e => set({ street: e.target.value })} /></label>
            <div className="sm:col-span-2"><ZoneFinder zones={p.zones} s={s} set={set} zone={zone} /></div>
          </>}
          <label className="flex flex-col gap-1"><span className="label">Name</span><input className="input" autoComplete="name" value={s.name} onChange={e => set({ name: e.target.value })} /></label>
          <label className="flex flex-col gap-1"><span className="label">Telefon (für Rückfragen)</span><input className="input" inputMode="tel" autoComplete="tel" value={s.phone} onChange={e => set({ phone: e.target.value })} /></label>
          <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">E-Mail für die Bestätigung (optional)</span><input className="input" type="email" autoComplete="email" value={s.email} onChange={e => set({ email: e.target.value })} /></label>
          <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">{s.mode === 'delivery' ? 'Hinweis für Küche und Fahrer (Allergien, Klingel, Etage …)' : 'Hinweis (Allergien, Wünsche …)'}</span><textarea className="input min-h-20" maxLength={400} value={s.note} onChange={e => set({ note: e.target.value })} /></label>
        </div>
        <p className="text-xs text-muted">Ihre Angaben werden nur auf diesem Gerät gespeichert, damit es nächstes Mal schneller geht.</p>
      </Step>

      <Step n={3} title="Zeit und Zahlung">
        <label className="flex flex-col gap-1"><span className="label">Wann?</span>
          <select className="input" value={when} onChange={e => setWhen(e.target.value)}>
            {p.open && <option value="asap">So schnell wie möglich ({s.mode === 'delivery' ? eta(r.delivery_minutes, r.delivery_lead, false) : eta(r.pickup_minutes, r.pickup_lead, true)})</option>}
            {slotList.map(t => <option key={t} value={t}>{fmtSlot(t, r.timezone)}</option>)}
          </select>
        </label>
        <div>
          <span className="label">Wie möchten Sie bezahlen?</span>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">{methods.map(([k, label, sub]) => (
            <button key={k} aria-pressed={s.payment === k} onClick={() => set({ payment: k })} className={`rounded-xl border-2 px-3 py-2 text-left ${s.payment === k ? 'border-brand bg-brand/10' : 'border-line'}`}>
              <span className="block font-bold">{label}</span><span className="block text-xs text-muted">{sub}</span>
            </button>
          ))}</div>
        </div>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <TotalsBox totals={totals} mode={s.mode} zone={zone} />
        <MinimumHint totals={totals} zone={zone} />
        {err && <p role="alert" className="rounded-xl border border-bad bg-bad-soft p-3 text-sm font-semibold">{err}</p>}
        <p className="text-xs text-muted">Mit dem Absenden bestellen Sie zahlungspflichtig bei {r.name}. Für frisch zubereitete Speisen besteht kein Widerrufsrecht. Wie wir Ihre Daten verwenden, steht im <a className="underline" href={`/s/${r.slug}/datenschutz`}>Datenschutz</a>.</p>
      </Step>
    </Sheet>
  );
}
