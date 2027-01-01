'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Check, Phone } from 'lucide-react';
import { eur } from '@/lib/money';
import type { ModifierSnapshot } from '@/lib/types';

const DriverMap = dynamic(() => import('./DriverMap'), { ssr: false, loading: () => <div className="h-56 rounded-2xl bg-surface-2" /> });

type Status = {
  number: number; status: string; fulfillment: string; scheduled_for: string | null; promised_at: string | null; cancel_reason: string | null;
  customer_name: string | null; delivery_street: string | null; delivery_city: string | null; payment_method: string; payment_status: string;
  delivery_fee_cents: number; deposit_cents?: number; total_cents: number; order_items: { number: string; name: string; quantity: number; unit_price_cents: number; modifiers: ModifierSnapshot[]; note: string | null }[];
  driver: { lat: number; lng: number; updated_at: string } | null;
};

export default function OrderStatus({ token, restaurant: r }: { token: string; restaurant: { slug: string; name: string; phone: string | null; street: string | null; city: string | null; timezone: string } }) {
  const [o, setO] = useState<Status | null>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/orders/${token}`, { cache: 'no-store' });
        if (res.status === 404) { setGone(true); return; }
        if (res.ok && !stop) setO(await res.json());
      } catch { /* retry on next tick */ }
    };
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 5000);
    return () => { stop = true; clearInterval(t); };
  }, [token]);

  if (gone) return <main className="gutter mx-auto max-w-xl py-16 text-center"><h1 className="font-display text-3xl font-extrabold">Bestellung nicht gefunden</h1><a href={`/s/${r.slug}`} className="btn btn-brand mt-6">Zur Speisekarte</a></main>;
  if (!o) return <main className="gutter mx-auto max-w-xl py-16" aria-busy="true"><div className="h-40 animate-pulse rounded-3xl bg-surface-2" /></main>;

  const delivery = o.fulfillment === 'delivery';
  const t = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: r.timezone }) : '';
  const stage = ({ awaiting_payment: -1, received: 0, accepted: 1, ready: 2, out_for_delivery: 3, completed: 4 } as Record<string, number>)[o.status] ?? -2;
  const steps = delivery ? ['Bestellung gesendet', 'Vom Restaurant angenommen', 'Fertig, der Fahrer holt sie ab', 'Unterwegs zu Ihnen', 'Geliefert'] : ['Bestellung gesendet', 'Vom Restaurant angenommen', 'Abholbereit', '', 'Abgeholt'];
  const shown = steps.map((label, i) => ({ label, i })).filter(x => x.label);
  const title = o.status === 'rejected' || o.status === 'cancelled' ? 'Leider nicht angenommen'
    : o.status === 'awaiting_payment' ? 'Zahlung wird geprüft'
    : o.status === 'received' ? `Danke${o.customer_name ? ', ' + o.customer_name.split(' ')[0] : ''}!`
    : o.status === 'ready' && !delivery ? 'Ihre Bestellung ist fertig'
    : o.status === 'out_for_delivery' ? 'Unterwegs zu Ihnen'
    : o.status === 'completed' ? (delivery ? 'Geliefert. Guten Appetit!' : 'Abgeholt. Guten Appetit!') : 'In Zubereitung';

  return (
    <main className="gutter mx-auto flex max-w-xl flex-col gap-5 py-8">
      <a href={`/s/${r.slug}`} className="text-sm font-semibold underline">← {r.name}</a>
      <div>
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        <p className="text-muted">{delivery ? `Lieferung an ${o.delivery_street}, ${o.delivery_city}` : `Abholung · ${r.street}, ${r.city}`}</p>
      </div>
      <div className="card p-5">
        <span className="eyebrow">Ihre Bestellnummer</span>
        <div className="num font-display text-7xl font-extrabold leading-none text-brand" style={{ WebkitTextStroke: '1px var(--fg)' }}>{o.number}</div>
      </div>
      {(o.status === 'rejected' || o.status === 'cancelled') ? (
        <div className="rounded-2xl border border-bad bg-bad-soft p-4 font-semibold">
          {o.cancel_reason ? `Grund: ${o.cancel_reason}. ` : ''}Bitte rufen Sie das Restaurant an{r.phone ? `: ${r.phone}` : ''}.
          {o.payment_method === 'online' && o.payment_status !== 'pending' && <span className="mt-1 block font-normal">Ihre Online-Zahlung wird automatisch erstattet.</span>}
        </div>
      ) : o.status === 'received' ? (
        <div className="card flex items-baseline justify-between p-4"><span>Wartet auf Bestätigung</span><span className="text-sm text-muted">meist unter 2 Minuten</span></div>
      ) : o.promised_at && stage >= 1 && stage < 3 ? (
        <div className="card flex items-baseline justify-between p-4"><span>{delivery ? 'Lieferung ca.' : 'Abholbereit ca.'}</span><span className="num text-3xl font-bold text-ok">{t(o.promised_at)} Uhr</span></div>
      ) : null}
      {o.status === 'out_for_delivery' && (o.driver ? <DriverMap lat={o.driver.lat} lng={o.driver.lng} /> : <p className="text-sm text-muted">Der Fahrer ist unterwegs. Der Live-Standort erscheint, sobald er geteilt wird.</p>)}
      {stage >= 0 && (
        <ol className="flex flex-col">
          {shown.map(({ label, i }) => {
            const done = i < stage || stage === 4, now = i === stage && stage !== 4;
            return (
              <li key={i} className={`grid grid-cols-[28px_minmax(0,1fr)] gap-3 py-2 ${done || now ? '' : 'text-muted'} ${now ? 'font-bold' : ''}`}>
                <span className={`mt-0.5 grid h-6 w-6 place-items-center rounded-full border-2 ${done ? 'border-ok bg-ok text-white' : now ? 'border-brand' : 'border-line'}`}>{done && <Check size={14} />}</span>{label}
              </li>
            );
          })}
        </ol>
      )}
      <div className="card flex flex-col gap-1 p-4 text-sm">
        {o.order_items.map((i, k) => (
          <div key={k} className="flex justify-between gap-3"><span>{i.quantity}× {i.number} {i.name}{i.modifiers.length > 0 && <span className="text-muted"> · {i.modifiers.map(m => (m.kind === 'remove' ? 'ohne ' : '') + m.option).join(', ')}</span>}</span><span className="num">{eur(i.unit_price_cents * i.quantity)}</span></div>
        ))}
        {(o.deposit_cents ?? 0) > 0 && <div className="flex justify-between"><span>Pfand</span><span className="num">{eur(o.deposit_cents!)}</span></div>}
        {o.delivery_fee_cents > 0 && <div className="flex justify-between"><span>Liefergebühr</span><span className="num">{eur(o.delivery_fee_cents)}</span></div>}
        <div className="mt-1 flex justify-between text-base font-extrabold"><span>Gesamt · {o.payment_method === 'online' ? (o.payment_status === 'paid' ? 'online bezahlt' : 'online') : o.payment_method === 'cash' ? 'bar' : 'Karte vor Ort'}</span><span className="num">{eur(o.total_cents)}</span></div>
      </div>
      {r.phone && <p className="flex items-center gap-2 text-sm text-muted"><Phone size={14} /> Fragen zur Bestellung? <span className="num font-semibold text-fg">{r.phone}</span></p>}
      <p className="text-xs text-muted">Diese Seite aktualisiert sich von selbst.</p>
    </main>
  );
}
