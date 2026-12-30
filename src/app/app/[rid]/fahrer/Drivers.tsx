'use client';
import { useEffect, useRef, useState } from 'react';
import { Navigation, MapPin } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { useLiveOrders, useTick, useWakeLock } from '@/components/dash/useLiveOrders';
import InstallApp from '@/components/dash/InstallApp';
import { PayLine, minsSince } from '@/components/dash/orderBits';
import type { Role } from '@/lib/types';

type D = { id: string; name: string; role: Role; user_id: string };

export default function Drivers({ rid, role, me, userId, drivers }: { rid: string; role: Role; me: string | null; userId: string; drivers: D[] }) {
  const { orders } = useLiveOrders(rid, ['accepted', 'ready', 'out_for_delivery']);
  const [msg, setMsg] = useState<string | null>(null);
  const [positions, setPositions] = useState<Record<string, { lat: number; lng: number; updated_at: string }>>({});
  useTick();
  const db = supabaseBrowser();
  const isDriver = role === 'driver';
  const deliveries = orders.filter(o => o.fulfillment === 'delivery');
  const mine = isDriver ? deliveries.filter(o => o.driver_id === me || (o.status === 'ready' && !o.driver_id)) : deliveries;

  useEffect(() => {
    if (isDriver) return;
    const load = async () => {
      const { data } = await db.from('driver_positions').select('user_id, lat, lng, updated_at').eq('restaurant_id', rid);
      setPositions(Object.fromEntries((data ?? []).map(p => [p.user_id, p])));
    };
    load(); const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [db, rid, isDriver]);

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await p; if (error) setMsg(error.message); };
  const maps = (o: { delivery_street: string | null; delivery_city: string | null }) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${o.delivery_street ?? ''}, ${o.delivery_city ?? ''}`)}`;

  return (
    <main className="gutter flex flex-col gap-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold">{isDriver ? 'Meine Touren' : 'Fahrer & Lieferungen'}</h1>
        <ShareLocation rid={rid} userId={userId} active={mine.some(o => o.status === 'out_for_delivery' && o.driver_id === me)} />
      </div>
      {isDriver && <InstallApp />}
      {msg && <p role="alert" className="rounded-xl bg-bad-soft p-3 font-semibold text-bad">{msg}</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {mine.map(o => {
          const driver = drivers.find(d => d.id === o.driver_id);
          return (
            <article key={o.id} className={`card flex flex-col gap-2 border-l-8 p-4 ${o.status === 'out_for_delivery' ? 'border-l-info' : o.status === 'ready' ? 'border-l-ok' : 'border-l-line'}`}>
              <div className="flex items-baseline justify-between gap-2"><b className="num text-2xl">#{o.number}</b><span className="text-sm text-muted">{o.status === 'accepted' ? 'in der Küche' : o.status === 'ready' ? `fertig seit ${minsSince(o.ready_at)} min` : `unterwegs seit ${minsSince(o.out_for_delivery_at)} min`}</span></div>
              <div className="font-semibold">{o.delivery_street}, {o.delivery_city}</div>
              <div className="text-sm text-muted">{o.customer_name} · <span className="num">{o.customer_phone}</span></div>
              {o.note && <p className="rounded-lg bg-warn-soft p-2 text-sm font-semibold">⚠ {o.note}</p>}
              <div className={o.payment_status !== 'paid' ? 'font-bold text-info' : ''}>{o.payment_status !== 'paid' ? 'Kassieren: ' : ''}<PayLine o={o} /></div>
              <a className="btn btn-ghost btn-sm" href={maps(o)} target="_blank" rel="noopener"><Navigation size={14} />Route öffnen</a>
              {!isDriver && (
                <label className="flex items-center gap-2 text-sm"><span className="label">Fahrer</span>
                  <select className="input min-h-9 py-1" value={o.driver_id ?? ''} onChange={e => run(db.rpc('assign_driver', { p_order: o.id, p_driver: (e.target.value || null) as string }))}>
                    <option value="">– nicht zugewiesen –</option>
                    {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </label>
              )}
              {!isDriver && driver && positions[driver.user_id] && (
                <a className="flex items-center gap-1 text-sm text-info underline" target="_blank" rel="noopener" href={`https://www.openstreetmap.org/?mlat=${positions[driver.user_id].lat}&mlon=${positions[driver.user_id].lng}#map=16/${positions[driver.user_id].lat}/${positions[driver.user_id].lng}`}>
                  <MapPin size={14} />{driver.name}: Standort vor {minsSince(positions[driver.user_id].updated_at)} min</a>
              )}
              <div className="mt-1 flex flex-wrap gap-2">
                {isDriver && o.status === 'ready' && !o.driver_id && me && <button className="btn btn-brand flex-1" onClick={() => run(db.rpc('assign_driver', { p_order: o.id, p_driver: me }))}>Tour übernehmen</button>}
                {o.status === 'ready' && (o.driver_id || !isDriver) && <button className="btn btn-ok flex-1" disabled={!o.driver_id} onClick={() => run(db.rpc('transition_order', { p_order: o.id, p_to: 'out_for_delivery', p_meta: {} }))}>{o.driver_id ? 'Losgefahren' : 'Erst Fahrer wählen'}</button>}
                {o.status === 'out_for_delivery' && <>
                  {o.payment_status !== 'paid' && o.payment_method !== 'online' && <button className="btn btn-ok flex-1" onClick={() => run(db.rpc('transition_order', { p_order: o.id, p_to: 'completed', p_meta: { paid: true } }))}>Kassiert & geliefert</button>}
                  <button className={`btn flex-1 ${o.payment_status === 'paid' ? 'btn-ok' : 'btn-ghost'}`} onClick={() => run(db.rpc('transition_order', { p_order: o.id, p_to: 'completed', p_meta: {} }))}>Geliefert</button>
                </>}
              </div>
            </article>
          );
        })}
        {!mine.length && <p className="text-muted">Gerade keine Lieferungen.</p>}
      </div>
    </main>
  );
}

/** Shares the device location every ~10 s while switched on. Customers see it only for orders that are out for delivery. */
function ShareLocation({ rid, userId, active }: { rid: string; userId: string; active: boolean }) {
  const [on, setOn] = useState(false);
  const [state, setState] = useState<string | null>(null);
  const last = useRef(0);
  useEffect(() => { try { setOn(localStorage.getItem('share-location') === '1'); } catch { /* ignore */ } }, []);
  useEffect(() => {
    if (!on || !('geolocation' in navigator)) return;
    const db = supabaseBrowser();
    const id = navigator.geolocation.watchPosition(async pos => {
      if (Date.now() - last.current < 10000) return;
      last.current = Date.now();
      const { error } = await db.from('driver_positions').upsert({ user_id: userId, restaurant_id: rid, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, heading: pos.coords.heading, updated_at: new Date().toISOString() });
      setState(error ? 'Standort konnte nicht gesendet werden' : `Standort gesendet ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`);
    }, err => setState(err.code === 1 ? 'Standortfreigabe abgelehnt. Bitte in den Browser-Einstellungen erlauben.' : 'Kein GPS-Signal'), { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [on, rid, userId]);
  const toggle = () => { const v = !on; setOn(v); try { localStorage.setItem('share-location', v ? '1' : '0'); } catch { /* ignore */ } if (!v) setState(null); };
  return (
    <div className="ml-auto flex flex-wrap items-center gap-2">
      <button className={`btn btn-sm ${on ? 'btn-ok' : active ? 'btn-brand' : 'btn-ghost'}`} onClick={toggle}><MapPin size={14} />{on ? 'Live-Standort an' : 'Live-Standort teilen'}</button>
      {on && <KeepAwake />}
      {state && <span className="text-xs text-muted">{state}</span>}
      {!on && active && <span className="text-xs font-semibold text-warn">Kunde sieht den Fahrer erst mit Live-Standort</span>}
    </div>
  );
}

/** Keeps the screen on while the live location is shared (GPS stops when the screen locks). */
function KeepAwake() { useWakeLock(); return null; }
