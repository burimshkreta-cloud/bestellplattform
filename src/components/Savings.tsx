'use client';
import { useState } from 'react';
import { eur } from '@/lib/money';

/** Compares platform commission with a flat monthly fee. */
export default function Savings({ monthlyFeeCents }: { monthlyFeeCents: number }) {
  const [orders, setOrders] = useState(400);
  const [avg, setAvg] = useState(24);
  const [rate, setRate] = useState(13);
  const turnover = orders * avg * 100;
  const commission = Math.round(turnover * rate / 100);
  const saved = commission - monthlyFeeCents;
  return (
    <div className="card grid gap-5 p-5 md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1"><span className="label">Online-Bestellungen pro Monat: <b className="num text-fg">{orders}</b></span><input type="range" min={50} max={2000} step={10} value={orders} onChange={e => setOrders(+e.target.value)} /></label>
        <label className="flex flex-col gap-1"><span className="label">Durchschnittlicher Bon: <b className="num text-fg">{avg} €</b></span><input type="range" min={10} max={60} value={avg} onChange={e => setAvg(+e.target.value)} /></label>
        <div className="flex flex-col gap-1"><span className="label">Provision heute</span>
          <div className="flex gap-2">{[[13, '13 % (eigene Fahrer)'], [30, '30 % (Plattform-Fahrer)']].map(([v, l]) => <button key={v} className="chip text-sm" aria-pressed={rate === v} onClick={() => setRate(v as number)}>{l}</button>)}</div></div>
      </div>
      <div className="flex flex-col justify-center gap-2 rounded-2xl bg-surface-2 p-5">
        <div className="flex justify-between"><span>Online-Umsatz</span><span className="num">{eur(turnover)}</span></div>
        <div className="flex justify-between text-bad"><span>Provision bei {rate} %</span><span className="num">− {eur(commission)}</span></div>
        <div className="flex justify-between"><span>Unser Festpreis</span><span className="num">− {eur(monthlyFeeCents)}</span></div>
        <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3"><span className="font-bold">Sie behalten zusätzlich</span><span className="num text-3xl font-bold text-ok">{eur(Math.max(0, saved))}</span></div>
        <p className="text-xs text-muted">pro Monat, Beispielrechnung. Provisionssätze laut Branchenberichten 2026, Ihr Vertrag kann abweichen.</p>
      </div>
    </div>
  );
}
