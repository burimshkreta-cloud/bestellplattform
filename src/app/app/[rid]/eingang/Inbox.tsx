'use client';
import { useState } from 'react';
import { Volume2, VolumeX, PauseCircle, PlayCircle } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { useLiveOrders, useAlarm, useTick } from '@/components/dash/useLiveOrders';
import { Mods, TypeTag, PayLine, minsSince, hhmm } from '@/components/dash/orderBits';
import { eur } from '@/lib/money';

const REASONS = ['Zu viel los', 'Artikel ausverkauft', 'Liefergebiet zu weit', 'Wir schließen gleich', 'Verdacht auf Fake-Bestellung'];

export default function Inbox(p: { rid: string; tz: string; pickupMinutes: number[]; deliveryMinutes: number[]; autoReject: number; accepting: boolean; pauseUntil: string | null }) {
  const { orders, error } = useLiveOrders(p.rid, ['received']);
  const today = useLiveOrders(p.rid, ['accepted', 'ready', 'out_for_delivery'], { sinceHours: 18 });
  const alarm = useAlarm(orders.length > 0);
  const [accepting, setAccepting] = useState(p.accepting);
  const [msg, setMsg] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  useTick(10000);
  const db = supabaseBrowser();

  async function act(id: string, to: 'accepted' | 'rejected', meta: Record<string, unknown>) {
    const { error } = await db.rpc('transition_order', { p_order: id, p_to: to, p_meta: meta as never });
    if (error) return setMsg(error.message);
    if (to === 'rejected') fetch('/api/refunds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: id }) }).catch(() => {});
    setRejecting(null);
  }
  async function pause(minutes: number | null) {
    const { error } = await db.rpc('set_accepting_orders', { p_restaurant: p.rid, p_accepting: minutes === null, p_minutes: minutes ?? undefined, p_reason: minutes ? 'Zu viel los, bitte später bestellen.' : undefined });
    if (error) setMsg(error.message); else setAccepting(minutes === null);
  }

  return (
    <main className="gutter flex flex-col gap-4 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Eingang</h1>
        <span className="text-sm text-muted">Neue Online-Bestellungen. Nicht angenommene Bestellungen werden nach {p.autoReject} Minuten automatisch abgelehnt.</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {alarm.enabled
            ? <button className="btn btn-ghost btn-sm" onClick={alarm.disable}><Volume2 size={16} />Ton an</button>
            : <button className="btn btn-brand btn-sm" onClick={alarm.enable}><VolumeX size={16} />Ton aktivieren</button>}
          {accepting
            ? <><button className="btn btn-ghost btn-sm" onClick={() => pause(30)}><PauseCircle size={16} />30 min pausieren</button><button className="btn btn-ghost btn-sm" onClick={() => pause(60)}>60 min</button></>
            : <button className="btn btn-bad btn-sm" onClick={() => pause(null)}><PlayCircle size={16} />Online-Bestellungen wieder annehmen</button>}
        </div>
      </div>
      {!accepting && <p className="rounded-xl border border-warn bg-warn-soft p-3 font-semibold">Online-Bestellungen sind pausiert. Kunden sehen „Gerade keine Online-Bestellungen“.</p>}
      {(error || msg) && <p role="alert" className="rounded-xl bg-bad-soft p-3 font-semibold text-bad">{error || msg}</p>}

      {orders.length === 0 ? (
        <div className="card grid place-items-center p-10 text-center">
          <p className="font-display text-xl font-extrabold">Keine neuen Bestellungen</p>
          <p className="mt-1 text-muted">Neue Online-Bestellungen erscheinen hier sofort{alarm.enabled ? ' mit Ton' : ''}.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {orders.map(o => {
            const left = p.autoReject - minsSince(o.received_at);
            const opts = o.fulfillment === 'delivery' ? p.deliveryMinutes : p.pickupMinutes;
            return (
              <article key={o.id} className="card flex flex-col gap-3 border-2 border-warn p-4">
                <div className="flex items-start justify-between gap-2">
                  <div><div className="num text-2xl font-bold">#{o.number}</div><TypeTag o={o} /></div>
                  <div className="text-right text-sm"><div className={`num font-bold ${left <= 2 ? 'text-bad' : ''}`}>noch {Math.max(0, left)} min</div><div className="text-muted">vor {minsSince(o.received_at)} min</div></div>
                </div>
                <div className="text-sm">
                  <div className="font-semibold">{o.customer_name} · <span className="num">{o.customer_phone}</span></div>
                  {o.fulfillment === 'delivery' && <div>{o.delivery_street}, {o.delivery_city}</div>}
                  <div className="font-semibold">{o.scheduled_for ? `Gewünscht: ${hhmm(o.scheduled_for, p.tz)} Uhr` : 'So schnell wie möglich'}</div>
                </div>
                <ul className="flex flex-col gap-1 border-y border-line py-2">
                  {o.order_items.map(i => <li key={i.id} className="text-sm"><b className="num">{i.quantity}×</b> <span className="num text-muted">{i.number}</span> <b>{i.name}</b> <span className="num float-right">{eur(i.unit_price_cents * i.quantity)}</span><Mods mods={i.modifiers as never} note={i.note} /></li>)}
                </ul>
                {o.note && <p className="rounded-lg bg-warn-soft p-2 text-sm font-semibold">⚠ {o.note}</p>}
                <PayLine o={o} />
                {rejecting === o.id ? (
                  <div className="flex flex-wrap gap-2">
                    {REASONS.map(r => <button key={r} className="btn btn-sm btn-bad" onClick={() => act(o.id, 'rejected', { reason: r })}>{r}</button>)}
                    <button className="btn btn-sm btn-ghost" onClick={() => setRejecting(null)}>Zurück</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted">Annehmen, fertig in:</span>
                    {opts.map(m => <button key={m} className="btn btn-ok" onClick={() => act(o.id, 'accepted', { minutes: m })}>{m} min</button>)}
                    <button className="btn btn-ghost" onClick={() => setRejecting(o.id)}>Ablehnen</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <section className="mt-4">
        <h2 className="eyebrow">Heute in Arbeit</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {today.orders.map(o => <span key={o.id} className="card px-3 py-2 text-sm"><b className="num">#{o.number}</b> · {o.customer_name ?? ''} · {o.status === 'accepted' ? `fertig ${hhmm(o.promised_at, p.tz)}` : o.status === 'ready' ? 'fertig' : 'unterwegs'}</span>)}
          {!today.orders.length && <span className="text-sm text-muted">Nichts in Arbeit.</span>}
        </div>
      </section>
    </main>
  );
}
