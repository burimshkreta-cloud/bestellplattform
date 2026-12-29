'use client';
import { useState } from 'react';
import { Maximize } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { useLiveOrders, useWakeLock, useTick, useAlarm } from '@/components/dash/useLiveOrders';
import { Mods, TypeTag, minsSince, hhmm, STATION_LABEL } from '@/components/dash/orderBits';
import type { Station } from '@/lib/types';

const STATIONS: (Station | 'all')[] = ['all', 'grill', 'pizza', 'kitchen'];

export default function Kitchen({ rid, tz, lead }: { rid: string; tz: string; lead: number }) {
  const { orders, error } = useLiveOrders(rid, ['accepted']);
  const [station, setStation] = useState<Station | 'all'>(() => { try { return (localStorage.getItem('station') as Station) || 'all'; } catch { return 'all'; } });
  const [msg, setMsg] = useState<string | null>(null);
  useWakeLock(); useTick(15000);
  const db = supabaseBrowser();
  // Pre-orders appear `lead` minutes before they are due
  const due = orders.filter(o => !o.scheduled_for || new Date(o.scheduled_for).getTime() - Date.now() < lead * 60000)
    .sort((a, b) => new Date(a.promised_at ?? a.created_at).getTime() - new Date(b.promised_at ?? b.created_at).getTime());
  const later = orders.length - due.length;
  const alarm = useAlarm(false);
  const relevant = (st: string) => station === 'all' ? st !== 'counter' : st === station;
  const list = due.filter(o => o.order_items.some(i => relevant(i.station)));
  const counts = Object.fromEntries(STATIONS.map(s => [s, due.filter(o => o.order_items.some(i => (s === 'all' ? i.station !== 'counter' : i.station === s) && !i.done_at)).length]));
  const pick = (s: Station | 'all') => { setStation(s); try { localStorage.setItem('station', s); } catch { /* ignore */ } };
  const call = async (fn: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await fn; if (error) setMsg(error.message); };

  return (
    <main className="kds-dark gutter flex min-h-full flex-1 flex-col gap-3 bg-bg py-3 text-fg">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Küche</h1>
        <div className="flex rounded-xl bg-surface-2 p-1" role="group" aria-label="Station">
          {STATIONS.map(s => <button key={s} aria-pressed={station === s} onClick={() => pick(s)} className={`rounded-lg px-3 py-2 text-sm font-bold ${station === s ? 'bg-surface text-fg shadow' : 'text-muted'}`}>{s === 'all' ? 'Alle' : STATION_LABEL[s]} <span className="num">{counts[s]}</span></button>)}
        </div>
        {later > 0 && <span className="pill bg-warn-soft text-warn">{later} Vorbestellung{later > 1 ? 'en' : ''} später</span>}
        <div className="ml-auto flex gap-2">
          {!alarm.enabled && <button className="btn btn-ghost btn-sm" onClick={alarm.enable}>Ton aktivieren</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}><Maximize size={14} />Vollbild</button>
        </div>
      </div>
      <p className="text-sm text-muted">Artikel antippen zum Abhaken. Rand: grün unter 12 min, gelb unter 20 min, rot darüber.</p>
      {(error || msg) && <p role="alert" className="rounded-xl bg-bad-soft p-3 font-semibold text-bad">{error || msg}</p>}
      <div className="grid flex-1 content-start gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {list.map(o => {
          const m = minsSince(o.accepted_at ?? o.created_at);
          const border = m >= 20 ? 'border-t-bad' : m >= 12 ? 'border-t-warn' : 'border-t-ok';
          const items = o.order_items.filter(i => relevant(i.station));
          const extra = station === 'all' ? o.order_items.filter(i => i.station === 'counter') : [];
          const stationDone = items.every(i => i.done_at);
          return (
            <article key={o.id} className={`card flex flex-col border-t-8 ${border} ${m >= 20 ? 'ring-2 ring-bad/40' : ''}`}>
              <div className="flex items-start justify-between gap-2 px-4 pt-3">
                <div><div className="num text-3xl font-bold">#{o.number}</div><TypeTag o={o} /></div>
                <div className="text-right text-sm text-muted"><div className="num text-lg font-bold text-fg">{m} min</div>{o.promised_at && <>bis {hhmm(o.promised_at, tz)}</>}{o.customer_name && <div>{o.customer_name}</div>}</div>
              </div>
              {o.note && <p className="mx-4 mt-2 rounded-lg bg-warn-soft p-2 text-sm font-bold">⚠ {o.note}</p>}
              <ul className="mt-2 flex flex-col px-2">
                {items.map(i => (
                  <li key={i.id}>
                    <button onClick={() => call(db.rpc('set_item_done', { p_item: i.id, p_done: !i.done_at }))} className={`flex w-full gap-3 rounded-lg border-t border-line px-2 py-2.5 text-left ${i.done_at ? 'opacity-40' : ''}`}>
                      <span className="num min-w-8 text-xl font-bold">{i.quantity}×</span>
                      <span className="min-w-0 flex-1"><b className={`text-lg ${i.done_at ? 'line-through' : ''}`}><span className="num mr-1 text-muted">{i.number}</span>{i.name}</b><Mods mods={i.modifiers as never} note={i.note} big /></span>
                      {station === 'all' && <span className="self-start rounded border border-line px-1.5 text-[10px] font-bold uppercase text-muted">{STATION_LABEL[i.station]}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {extra.length > 0 && <p className="px-4 pt-1 text-sm text-muted">Dazupacken: {extra.map(i => `${i.quantity}× ${i.name}${(i.modifiers as { option: string }[]).length ? ' (' + (i.modifiers as { option: string }[]).map(x => x.option).join(', ') + ')' : ''}`).join(', ')}</p>}
              <div className="mt-auto p-3">
                {station === 'all'
                  ? <button className="btn btn-ok w-full text-base" onClick={() => call(db.rpc('transition_order', { p_order: o.id, p_to: 'ready', p_meta: {} }))}>{o.fulfillment === 'delivery' ? 'Fertig · an Fahrer' : `Fertig · #${o.number} aufrufen`}</button>
                  : <button className="btn btn-ok w-full" disabled={stationDone} onClick={() => call(db.rpc('set_station_done', { p_order: o.id, p_station: station }))}>{stationDone ? 'Station erledigt' : `${STATION_LABEL[station]} fertig`}</button>}
              </div>
            </article>
          );
        })}
        {!list.length && <div className="col-span-full grid place-items-center py-20 text-center"><p className="font-display text-2xl font-extrabold">Alles erledigt</p><p className="text-muted">Angenommene Bestellungen erscheinen hier sofort.</p></div>}
      </div>
    </main>
  );
}
