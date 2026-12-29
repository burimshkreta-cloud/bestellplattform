'use client';
import { useState } from 'react';
import type { Tables } from '@/lib/database.types';

export default function Billing({ rid, status, trialEnds, sub, ok, ready, prices }: { rid: string; status: string; trialEnds: string; sub: Tables<'subscriptions'> | null; ok: boolean; ready: boolean; prices: { monthly: string; yearly: string } }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const go = async (path: string, body: object) => {
    setBusy(true); setErr(null);
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({})); setBusy(false);
    if (d.url) location.href = d.url; else setErr(d.error ?? 'Stripe ist gerade nicht erreichbar.');
  };
  const active = sub?.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(sub.status ?? '');
  const label: Record<string, string> = { trial: 'Testphase', active: 'Aktiv', past_due: 'Zahlung offen', suspended: 'Pausiert' };
  return (
    <main className="gutter mx-auto flex w-full max-w-3xl flex-col gap-4 py-4">
      <h1 className="font-display text-2xl font-extrabold">Abo</h1>
      {ok && <p className="rounded-xl bg-ok-soft p-3 font-semibold text-ok">Danke! Das Abo ist abgeschlossen. Die Bestätigung kann einen Moment dauern.</p>}
      <section className="card p-4">
        <p className="eyebrow">Status</p>
        <p className="mt-1 font-display text-2xl font-extrabold">{label[status] ?? status}</p>
        {status === 'trial' && <p className="text-muted">Testphase bis {new Date(trialEnds).toLocaleDateString('de-DE')}. Danach nimmt der Shop nur mit aktivem Abo Bestellungen an.</p>}
        {sub?.current_period_end && <p className="text-muted">Nächste Abrechnung: {new Date(sub.current_period_end).toLocaleDateString('de-DE')}{sub.cancel_at_period_end ? ' (gekündigt zum Laufzeitende)' : ''}</p>}
      </section>
      {!ready ? <p className="text-muted">Die Abrechnung ist noch nicht eingerichtet. Bitte wenden Sie sich an Ihren Ansprechpartner.</p> : active ? (
        <button className="btn btn-brand self-start" disabled={busy} onClick={() => go('/api/billing/portal', { rid })}>Rechnungen, Zahlungsart und Kündigung</button>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {(['monthly', 'yearly'] as const).map(p => (
            <div key={p} className="card flex flex-col gap-2 p-4">
              <p className="eyebrow">{p === 'monthly' ? 'Monatlich' : 'Jährlich · 2 Monate geschenkt'}</p>
              <p className="font-display text-2xl font-extrabold">{prices[p]}</p>
              <p className="text-sm text-muted">Online-Shop ohne Provision, Küchenbildschirm, Theke, Lieferung mit Live-Standort, Statistik. Monatlich kündbar.</p>
              <button className="btn btn-brand mt-auto" disabled={busy} onClick={() => go('/api/billing/checkout', { rid, plan: p })}>Abo abschließen</button>
            </div>
          ))}
        </div>
      )}
      {err && <p className="font-semibold text-bad">{err}</p>}
      <p className="text-xs text-muted">Alle Preise zzgl. MwSt. Zahlungen und Rechnungen laufen sicher über Stripe.</p>
    </main>
  );
}
