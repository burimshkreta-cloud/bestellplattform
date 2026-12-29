import { requireMember } from '@/lib/auth';
import { computeStats, type StatOrder } from '@/lib/stats';
import { zoned } from '@/lib/hours';
import Stats from './Stats';
export const metadata = { title: 'Statistik' };
export const dynamic = 'force-dynamic';

const RANGES: Record<string, [string, number, number]> = { heute: ['Heute', 0, 0], gestern: ['Gestern', 1, 1], '7': ['7 Tage', 6, 0], '30': ['30 Tage', 29, 0], '90': ['90 Tage', 89, 0] };

export default async function Page({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ r?: string }> }) {
  const { rid } = await params; const sp = await searchParams;
  const { db, restaurant: r } = await requireMember(rid, ['owner', 'manager']);
  const key = sp.r && RANGES[sp.r] ? sp.r : 'heute';
  const [, from, to] = RANGES[key];
  const today = zoned(new Date(), r.timezone).ymd;
  const shift = (n: number) => { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const { data } = await db.from('orders').select('number, business_day, created_at, source, fulfillment, status, payment_method, payment_status, total_cents, delivery_fee_cents, received_at, accepted_at, ready_at, cancel_reason, delivery_zones(name), order_items(number, name, quantity, unit_price_cents)')
    .eq('restaurant_id', rid).gte('business_day', shift(from)).lte('business_day', shift(to)).order('created_at', { ascending: false }).limit(10000);
  const rows: StatOrder[] = (data ?? []).map(o => ({ ...o, zone_name: (o.delivery_zones as unknown as { name: string } | null)?.name ?? null, items: o.order_items }));
  return <Stats rid={rid} range={key} ranges={Object.fromEntries(Object.entries(RANGES).map(([k, v]) => [k, v[0]]))} stats={computeStats(rows, r.timezone)}
    recent={rows.slice(0, 300).map(o => ({ number: o.number, day: o.business_day, created_at: o.created_at, source: o.source, fulfillment: o.fulfillment, status: o.status, payment: o.payment_method, paid: o.payment_status, total: o.total_cents, zone: o.zone_name, items: o.items.map(i => `${i.quantity}× ${i.number} ${i.name}`).join(', ') }))} tz={r.timezone} />;
}
