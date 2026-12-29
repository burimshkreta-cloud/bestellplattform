// Pure statistics over order rows (unit-tested).
export type StatOrder = {
  number: number; business_day: string; created_at: string; source: string; fulfillment: string; status: string; payment_method: string; payment_status: string;
  total_cents: number; delivery_fee_cents: number; received_at: string | null; accepted_at: string | null; ready_at: string | null; zone_name: string | null; cancel_reason: string | null;
  items: { number: string; name: string; quantity: number; unit_price_cents: number }[];
};

const mins = (a: string | null, b: string | null) => a && b ? (new Date(b).getTime() - new Date(a).getTime()) / 60000 : null;
const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null && x >= 0 && x < 600); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

export function computeStats(rows: StatOrder[], tz: string) {
  const valid = rows.filter(o => !['rejected', 'cancelled', 'awaiting_payment'].includes(o.status));
  const lost = rows.filter(o => o.status === 'rejected' || o.status === 'cancelled');
  const revenue = valid.reduce((s, o) => s + o.total_cents, 0);
  const count = valid.length;
  const by = <K extends string>(f: (o: StatOrder) => K) => { const m: Record<string, { n: number; cents: number }> = {}; for (const o of valid) { const k = f(o); m[k] ??= { n: 0, cents: 0 }; m[k].n++; m[k].cents += o.total_cents; } return m; };
  const hourOf = (iso: string) => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: tz }).format(new Date(iso)));
  const dayOf = (iso: string) => new Date(new Date(iso).toLocaleString('en-US', { timeZone: tz })).getDay();
  const hours = Array.from({ length: 24 }, (_, h) => ({ h, cents: 0, n: 0 }));
  const weekdays = Array.from({ length: 7 }, (_, d) => ({ d, cents: 0, n: 0 }));
  const items: Record<string, { label: string; qty: number; cents: number }> = {};
  for (const o of valid) {
    const h = hours[hourOf(o.created_at)]; h.cents += o.total_cents; h.n++;
    const w = weekdays[dayOf(o.created_at)]; w.cents += o.total_cents; w.n++;
    for (const i of o.items) { const k = i.number + ' ' + i.name; items[k] ??= { label: k, qty: 0, cents: 0 }; items[k].qty += i.quantity; items[k].cents += i.quantity * i.unit_price_cents; }
  }
  const reasons: Record<string, number> = {};
  for (const o of lost) { const r = o.cancel_reason || 'Ohne Grund'; reasons[r] = (reasons[r] ?? 0) + 1; }
  const openCents = valid.filter(o => o.payment_status !== 'paid' && o.payment_method !== 'online').reduce((s, o) => s + o.total_cents, 0);
  return {
    revenue, count, avg: count ? Math.round(revenue / count) : 0, fees: valid.reduce((s, o) => s + o.delivery_fee_cents, 0),
    bySource: by(o => o.source), byFulfillment: by(o => o.fulfillment), byPayment: by(o => o.payment_method), byZone: by(o => o.zone_name ?? '–'),
    hours: hours.filter(h => h.n > 0 || (h.h >= 10 && h.h <= 23)), weekdays,
    topItems: Object.values(items).sort((a, b) => b.qty - a.qty).slice(0, 10),
    lost: lost.length, lostCents: lost.reduce((s, o) => s + o.total_cents, 0), reasons,
    avgAcceptMin: avg(valid.filter(o => o.source === 'online').map(o => mins(o.received_at, o.accepted_at))),
    avgPrepMin: avg(valid.map(o => mins(o.accepted_at, o.ready_at))),
    openCents,
  };
}
