'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { useLiveOrders, useTick } from '@/components/dash/useLiveOrders';
import { TypeTag, PayLine, minsSince, hhmm } from '@/components/dash/orderBits';

export default function Pass({ rid, tz, monitorUrl }: { rid: string; tz: string; monitorUrl: string | null }) {
  const { orders } = useLiveOrders(rid, ['accepted', 'ready']);
  const [msg, setMsg] = useState<string | null>(null);
  useTick();
  const db = supabaseBrowser();
  const ready = orders.filter(o => o.status === 'ready' && o.fulfillment !== 'delivery');
  const prep = orders.filter(o => o.status === 'accepted' && o.fulfillment !== 'delivery');
  async function done(id: string, paid: boolean) {
    const { error } = await db.rpc('transition_order', { p_order: id, p_to: 'completed', p_meta: { paid } });
    if (error) setMsg(error.message);
  }
  return (
    <main className="gutter flex flex-col gap-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold">Ausgabe</h1>
        <span className="text-sm text-muted">Abholung und Hier essen. Lieferungen stehen unter Fahrer.</span>
        {monitorUrl && <span className="ml-auto text-sm">Abholmonitor für den Gastraum-Bildschirm: <code className="select-all rounded bg-surface-2 px-1.5 py-0.5 text-xs">{monitorUrl}</code></span>}
      </div>
      {msg && <p role="alert" className="rounded-xl bg-bad-soft p-3 font-semibold text-bad">{msg}</p>}
      <section>
        <h2 className="eyebrow">Abholbereit</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ready.map(o => (
            <article key={o.id} className="card flex flex-col gap-2 border-2 border-ok p-4">
              <div className="flex items-start justify-between"><span className="num text-4xl font-bold text-ok">{o.number}</span><TypeTag o={o} /></div>
              <div className="text-sm">{o.customer_name} {o.customer_phone && <span className="num text-muted">{o.customer_phone}</span>} · fertig seit {minsSince(o.ready_at)} min</div>
              <ul className="text-sm text-muted">{o.order_items.map(i => <li key={i.id}>{i.quantity}× {i.name}</li>)}</ul>
              <PayLine o={o} />
              <div className="flex gap-2">
                {o.payment_status !== 'paid' && o.payment_method !== 'online' && <button className="btn btn-ok flex-1" onClick={() => done(o.id, true)}>Bezahlt & übergeben</button>}
                <button className={`btn flex-1 ${o.payment_status === 'paid' ? 'btn-ok' : 'btn-ghost'}`} onClick={() => done(o.id, false)}>Übergeben</button>
              </div>
            </article>
          ))}
          {!ready.length && <p className="text-sm text-muted">Gerade nichts abholbereit.</p>}
        </div>
      </section>
      <section>
        <h2 className="eyebrow">In Zubereitung</h2>
        <div className="mt-2 flex flex-wrap gap-2">{prep.map(o => <span key={o.id} className="card px-3 py-2"><b className="num">#{o.number}</b> <span className="text-sm text-muted">bis {hhmm(o.promised_at, tz)}</span></span>)}</div>
      </section>
    </main>
  );
}
