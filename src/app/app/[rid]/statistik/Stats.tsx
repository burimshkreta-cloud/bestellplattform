'use client';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { eur } from '@/lib/money';
import { toCsv } from '@/lib/csv';
import { WEEKDAYS } from '@/lib/hours';
import type { computeStats } from '@/lib/stats';
import { FULFILL_LABEL, SOURCE_LABEL, PAY_LABEL, STATUS_LABEL } from '@/components/dash/orderBits';

type S = ReturnType<typeof computeStats>;
type Row = { number: number; day: string; created_at: string; source: string; fulfillment: string; status: string; payment: string; paid: string; total: number; zone: string | null; items: string };

function Bars({ data, label }: { data: { k: string; v: number }[]; label: string }) {
  const max = Math.max(1, ...data.map(d => d.v));
  const W = 560, H = 160, bw = W / Math.max(1, data.length);
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label={label}>
      <line x1="0" x2={W} y1={H} y2={H} stroke="var(--line)" />
      {data.map((d, i) => {
        const h = (d.v / max) * (H - 16);
        return <g key={d.k}>
          <rect x={i * bw + 3} y={H - h} width={Math.max(2, bw - 6)} height={h} rx="4" fill="var(--brand)" />
          {d.v > 0 && <text x={i * bw + bw / 2} y={H - h - 4} textAnchor="middle" fontSize="10" fill="var(--muted)" className="num">{Math.round(d.v / 100)}</text>}
          <text x={i * bw + bw / 2} y={H + 15} textAnchor="middle" fontSize="11" fill="var(--muted)">{d.k}</text>
        </g>;
      })}
    </svg>
  );
}
function Split({ title, data, labels }: { title: string; data: Record<string, { n: number; cents: number }>; labels: Record<string, string> }) {
  const total = Object.values(data).reduce((s, x) => s + x.cents, 0) || 1;
  return (
    <div className="card p-4"><h3 className="eyebrow">{title}</h3>
      <ul className="mt-2 flex flex-col gap-2">{Object.entries(data).sort((a, b) => b[1].cents - a[1].cents).map(([k, v]) => (
        <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 text-sm"><span>{labels[k] ?? k} <span className="text-muted">({v.n})</span></span><span className="num font-semibold">{eur(v.cents)}</span>
          <span className="col-span-2 mt-1 h-2 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-fg" style={{ width: `${(v.cents / total) * 100}%` }} /></span></li>
      ))}{!Object.keys(data).length && <li className="text-sm text-muted">Keine Daten</li>}</ul>
    </div>
  );
}

export default function Stats({ rid, range, ranges, stats: s, recent, tz }: { rid: string; range: string; ranges: Record<string, string>; stats: S; recent: Row[]; tz: string }) {
  const exportCsv = () => {
    const rows = [['Datum', 'Uhrzeit', 'Bon', 'Quelle', 'Art', 'Status', 'Zahlung', 'Bezahlt', 'Betrag', 'Ort', 'Artikel'],
      ...recent.map(r => [r.day, new Date(r.created_at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: tz }), String(r.number), SOURCE_LABEL[r.source], FULFILL_LABEL[r.fulfillment], STATUS_LABEL[r.status], PAY_LABEL[r.payment], r.paid === 'paid' ? 'ja' : 'nein', (r.total / 100).toFixed(2).replace('.', ','), r.zone ?? '', r.items]),
      [], ['Hinweis: Diese Übersicht ist kein steuerlicher Beleg und ersetzt nicht die Kasse.']];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + toCsv(rows)], { type: 'text/csv;charset=utf-8' })); a.download = `bestellungen-${range}.csv`; a.click();
  };
  const kpi = (label: string, value: string, sub?: string) => <div className="card p-4"><p className="eyebrow">{label}</p><p className="num mt-1 text-2xl font-bold">{value}</p>{sub && <p className="text-sm text-muted">{sub}</p>}</div>;
  return (
    <main className="gutter flex flex-col gap-4 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Statistik</h1>
        <div className="flex flex-wrap gap-1">{Object.entries(ranges).map(([k, l]) => <Link key={k} href={`/app/${rid}/statistik?r=${k}`} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${range === k ? 'bg-fg text-bg' : 'bg-surface-2 text-muted'}`}>{l}</Link>)}</div>
        <button className="btn btn-ghost btn-sm ml-auto" onClick={exportCsv}><Download size={14} />CSV exportieren</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {kpi('Umsatz', eur(s.revenue), `${s.count} Bestellungen · Ø ${eur(s.avg)}`)}
        {kpi('Offen (bar/Karte)', eur(s.openCents), 'nicht als bezahlt markiert')}
        {kpi('Ø Annahme online', s.avgAcceptMin !== null ? `${s.avgAcceptMin.toFixed(1).replace('.', ',')} min` : '–', 'Eingang bis angenommen')}
        {kpi('Ø Zubereitung', s.avgPrepMin !== null ? `${Math.round(s.avgPrepMin)} min` : '–', 'angenommen bis fertig')}
        {kpi('Abgelehnt/storniert', String(s.lost), eur(s.lostCents) + ' entgangen')}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card p-4"><h3 className="eyebrow">Umsatz pro Stunde (€)</h3><Bars label="Umsatz pro Stunde" data={s.hours.map(h => ({ k: String(h.h), v: h.cents }))} /></div>
        <div className="card p-4"><h3 className="eyebrow">Umsatz pro Wochentag (€)</h3><Bars label="Umsatz pro Wochentag" data={[1, 2, 3, 4, 5, 6, 0].map(d => ({ k: WEEKDAYS[d].slice(0, 2), v: s.weekdays[d].cents }))} /></div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Split title="Quelle" data={s.bySource} labels={SOURCE_LABEL} />
        <Split title="Bestellart" data={s.byFulfillment} labels={FULFILL_LABEL} />
        <Split title="Zahlung" data={s.byPayment} labels={PAY_LABEL} />
        <Split title="Liefergebiete" data={Object.fromEntries(Object.entries(s.byZone).filter(([k]) => k !== '–'))} labels={{}} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
        <div className="card p-4"><h3 className="eyebrow">Meistverkauft</h3>
          <ol className="mt-2 flex flex-col gap-1 text-sm">{s.topItems.map(i => <li key={i.label} className="flex justify-between gap-2"><span>{i.label}</span><span className="num">{i.qty}× · {eur(i.cents)}</span></li>)}{!s.topItems.length && <li className="text-muted">Keine Daten</li>}</ol></div>
        <div className="card p-4"><h3 className="eyebrow">Gründe für Ablehnung</h3>
          <ul className="mt-2 flex flex-col gap-1 text-sm">{Object.entries(s.reasons).map(([k, v]) => <li key={k} className="flex justify-between"><span>{k}</span><span className="num">{v}</span></li>)}{!s.lost && <li className="text-muted">Keine</li>}</ul></div>
      </div>
      <p className="text-xs text-muted">Hinweis: Diese Statistik ist kein steuerlicher Beleg und ersetzt nicht die Kasse. Bitte gleichen Sie die Tagessumme mit Ihrer Kasse ab.</p>
    </main>
  );
}
