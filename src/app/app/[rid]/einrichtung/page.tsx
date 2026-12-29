import Link from 'next/link';
import { Check } from 'lucide-react';
import { requireMember } from '@/lib/auth';
import { shopUrl } from '@/lib/env';
import GoLive from './GoLive';
export const metadata = { title: 'Einrichtung' };
export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { db, restaurant: r } = await requireMember(rid, ['owner', 'manager']);
  const [items, hours, zones, team, orders, sub] = await Promise.all([
    db.from('menu_items').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid).eq('active', true).not('name', 'ilike', '%(Beispiel)%'),
    db.from('opening_hours').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid),
    db.from('delivery_zones').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid),
    db.from('memberships').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid),
    db.from('orders').select('id', { count: 'exact', head: true }).eq('restaurant_id', rid),
    db.from('subscriptions').select('status').eq('restaurant_id', rid).maybeSingle(),
  ]);
  const impressumOk = !!r.impressum && r.impressum.length > 60 && !/bitte eintragen/i.test(r.impressum);
  const steps: { done: boolean; title: string; text: string; href: string; must?: boolean }[] = [
    { done: !!(r.street && r.phone && r.zip), title: 'Adresse und Telefon', text: 'Erscheinen im Shop und auf der Bestellbestätigung.', href: 'einstellungen', must: true },
    { done: impressumOk, title: 'Impressum', text: 'Pflicht für jeden Online-Shop in Deutschland.', href: 'einstellungen', must: true },
    { done: (items.count ?? 0) >= 5, title: 'Speisekarte', text: 'Gerichte mit Nummern, Preisen und Optionen. CSV-Import spart Zeit.', href: 'speisekarte', must: true },
    { done: (hours.count ?? 0) > 0, title: 'Öffnungs- und Lieferzeiten', text: 'Inklusive Ruhetag und Urlaub.', href: 'zeiten', must: true },
    { done: !r.delivery_enabled || (zones.count ?? 0) > 0, title: 'Liefergebiete', text: 'Orte mit Mindestbestellwert und Gebühr.', href: 'zeiten' },
    { done: !!r.logo_url, title: 'Logo und Farbe', text: 'Damit der Shop nach Ihrem Restaurant aussieht.', href: 'einstellungen' },
    { done: (team.count ?? 0) > 1, title: 'Team einladen', text: 'Personal, Küchen-Tablet und Fahrer.', href: 'team' },
    { done: r.stripe_charges_enabled || !r.pay_online, title: 'Online-Zahlung (optional)', text: 'Karte, Apple Pay und Google Pay über Ihr eigenes Stripe-Konto.', href: 'einstellungen' },
    { done: (orders.count ?? 0) > 0, title: 'Testbestellung', text: 'Einmal selbst im Shop bestellen und in der Küche fertigmelden.', href: 'eingang' },
    { done: ['active', 'trialing'].includes(sub.data?.status ?? ''), title: 'Abo abschließen', text: 'Nach der Testphase, damit der Shop weiterläuft.', href: 'abo' },
  ];
  const ready = steps.filter(s => s.must).every(s => s.done);
  return (
    <main className="gutter mx-auto flex w-full max-w-3xl flex-col gap-4 py-6">
      <div><h1 className="font-display text-3xl font-extrabold">Einrichtung</h1><p className="text-muted">In etwa einer Stunde ist Ihr Shop bereit. Ihr Shop: <a className="underline" href={shopUrl(r.slug)} target="_blank" rel="noopener">{shopUrl(r.slug)}</a></p></div>
      <ol className="card divide-y divide-line">
        {steps.map((s, i) => (
          <li key={i}><Link href={`/app/${rid}/${s.href}`} className="flex items-start gap-3 p-4">
            <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${s.done ? 'border-ok bg-ok text-white' : 'border-line'}`}>{s.done ? <Check size={16} /> : <span className="num text-xs text-muted">{i + 1}</span>}</span>
            <span><b>{s.title}</b>{s.must && !s.done && <span className="ml-2 pill bg-warn-soft text-warn">Pflicht</span>}<span className="block text-sm text-muted">{s.text}</span></span>
          </Link></li>
        ))}
      </ol>
      <GoLive rid={rid} ready={ready} live={r.setup_complete} />
    </main>
  );
}
