import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isPlatformAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { shopUrl } from '@/lib/env';
import { eur } from '@/lib/money';
import AdminActions from './AdminActions';
export const metadata = { title: 'Plattform' };
export const dynamic = 'force-dynamic';

export default async function Admin() {
  if (!(await isPlatformAdmin())) notFound();
  const db = supabaseAdmin();
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [{ data: rs }, { data: subs }, { data: orders }] = await Promise.all([
    db.from('restaurants').select('id, name, slug, city, status, trial_ends_at, setup_complete, stripe_charges_enabled, created_at').order('created_at', { ascending: false }),
    db.from('subscriptions').select('restaurant_id, status, price_id, current_period_end'),
    db.from('orders').select('restaurant_id, total_cents, status').gte('created_at', since).limit(50000),
  ]);
  const per = new Map<string, { n: number; cents: number }>();
  for (const o of orders ?? []) { if (o.status === 'rejected' || o.status === 'cancelled') continue; const x = per.get(o.restaurant_id) ?? { n: 0, cents: 0 }; x.n++; x.cents += o.total_cents; per.set(o.restaurant_id, x); }
  const active = (rs ?? []).filter(r => r.status === 'active').length;
  return (
    <main className="gutter mx-auto flex max-w-6xl flex-col gap-4 py-6">
      <div className="flex items-center gap-3"><h1 className="font-display text-3xl font-extrabold">Plattform</h1><Link href="/app" className="btn btn-ghost btn-sm ml-auto">Zurück</Link></div>
      <div className="grid gap-3 sm:grid-cols-4">
        {[['Restaurants', String(rs?.length ?? 0)], ['Zahlende', String(active)], ['In Testphase', String((rs ?? []).filter(r => r.status === 'trial').length)], ['Bestellungen 30 Tage', String(orders?.length ?? 0)]].map(([l, v]) => <div key={l} className="card p-4"><p className="eyebrow">{l}</p><p className="num text-2xl font-bold">{v}</p></div>)}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead><tr className="text-left text-muted"><th className="p-3">Restaurant</th><th>Status</th><th>Abo</th><th>Live</th><th>Online-Zahlung</th><th className="text-right">30 Tage</th><th className="p-3"></th></tr></thead>
          <tbody>{(rs ?? []).map(r => { const s = subs?.find(x => x.restaurant_id === r.id); const p = per.get(r.id); return (
            <tr key={r.id} className="border-t border-line">
              <td className="p-3"><b>{r.name}</b><span className="block text-muted">{r.city} · <a className="underline" href={shopUrl(r.slug)} target="_blank" rel="noopener">{r.slug}</a></span></td>
              <td>{r.status}{r.status === 'trial' && <span className="block text-xs text-muted">bis {new Date(r.trial_ends_at).toLocaleDateString('de-DE')}</span>}</td>
              <td>{s?.status ?? '–'}{s?.current_period_end && <span className="block text-xs text-muted">{new Date(s.current_period_end).toLocaleDateString('de-DE')}</span>}</td>
              <td>{r.setup_complete ? 'ja' : 'nein'}</td><td>{r.stripe_charges_enabled ? 'ja' : '–'}</td>
              <td className="num text-right">{p ? `${p.n} · ${eur(p.cents)}` : '–'}</td>
              <td className="p-3"><AdminActions rid={r.id} status={r.status} /></td>
            </tr>); })}</tbody>
        </table>
      </div>
    </main>
  );
}
