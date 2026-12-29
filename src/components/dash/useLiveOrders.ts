'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import type { Order, OrderItem, OrderStatus } from '@/lib/types';

export type LiveOrder = Order & { order_items: OrderItem[] };

/** Orders of a restaurant with the given statuses, kept live through Supabase Realtime (with a polling fallback). */
export function useLiveOrders(rid: string, statuses: OrderStatus[], opts: { sinceHours?: number } = {}) {
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const key = statuses.join(',');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const load = useCallback(async () => {
    const db = supabaseBrowser();
    let q = db.from('orders').select('*, order_items(*)').eq('restaurant_id', rid).in('status', key.split(',') as OrderStatus[]).order('created_at');
    if (opts.sinceHours) q = q.gte('created_at', new Date(Date.now() - opts.sinceHours * 3600000).toISOString());
    const { data, error } = await q;
    if (error) setError('Verbindung zum Server unterbrochen. Neuer Versuch läuft …');
    else { setError(null); setOrders((data ?? []).map(o => ({ ...o, order_items: [...o.order_items].sort((a, b) => a.sort - b.sort) }))); }
    setLoading(false);
  }, [rid, key, opts.sinceHours]);
  const schedule = useCallback(() => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(load, 250); }, [load]);

  useEffect(() => {
    load();
    const db = supabaseBrowser();
    const ch = db.channel(`orders-${rid}-${key}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${rid}` }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items', filter: `restaurant_id=eq.${rid}` }, schedule)
      .subscribe();
    const poll = setInterval(load, 20000); // safety net if a realtime event is missed
    const vis = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', vis);
    return () => { db.removeChannel(ch); clearInterval(poll); document.removeEventListener('visibilitychange', vis); };
  }, [rid, key, load, schedule]);
  return { orders, loading, error, reload: load };
}

/** Number of online orders waiting for acceptance (for the nav badge). */
export function useIncomingCount(rid: string, enabled: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const db = supabaseBrowser();
    const load = async () => {
      const { count } = await db.from('orders').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid).eq('status', 'received');
      setN(count ?? 0);
      document.title = (count ? `(${count}) ` : '') + document.title.replace(/^\(\d+\)\s/, '');
    };
    load();
    const ch = db.channel(`badge-${rid}-${Math.random().toString(36).slice(2)}`).on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${rid}` }, load).subscribe();
    const t = setInterval(load, 30000);
    return () => { db.removeChannel(ch); clearInterval(t); };
  }, [rid, enabled]);
  return n;
}

/** Repeating alert tone while `active`. Browsers need one tap before sound is allowed. */
export function useAlarm(active: boolean) {
  const [enabled, setEnabled] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => { try { setEnabled(localStorage.getItem('sound') === '1'); } catch { /* ignore */ } }, []);
  const beep = useCallback(() => {
    try {
      ctx.current = ctx.current ?? new AudioContext();
      const c = ctx.current;
      [0, 0.22, 0.44].forEach(d => {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.value = 880; g.gain.value = 0.18; o.connect(g); g.connect(c.destination);
        o.start(c.currentTime + d); o.stop(c.currentTime + d + 0.14);
      });
    } catch { /* audio unavailable */ }
  }, []);
  useEffect(() => {
    if (!active || !enabled) return;
    beep();
    const t = setInterval(beep, 15000);
    if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') new Notification('Neue Online-Bestellung');
    return () => clearInterval(t);
  }, [active, enabled, beep]);
  const enable = () => {
    setEnabled(true); try { localStorage.setItem('sound', '1'); } catch { /* ignore */ }
    beep();
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  };
  const disable = () => { setEnabled(false); try { localStorage.setItem('sound', '0'); } catch { /* ignore */ } };
  return { enabled, enable, disable };
}

/** Keeps the screen on (kitchen tablets). */
export function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const req = async () => { try { lock = await (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request('screen'); } catch { /* not supported */ } };
    req();
    const vis = () => document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); };
  }, []);
}

/** Re-render every `ms` so waiting times stay current. */
export function useTick(ms = 20000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t); }, [ms]);
}
