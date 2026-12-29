'use client';
import { useState, useTransition } from 'react';
import { inviteMember, updateMember } from './actions';
import type { Role } from '@/lib/types';

const ROLES: [Role, string, string][] = [
  ['owner', 'Inhaber', 'Alles inkl. Abo und Team'], ['manager', 'Leitung', 'Speisekarte, Zeiten, Statistik'], ['staff', 'Personal', 'Eingang, Theke, Küche, Ausgabe, Fahrer zuweisen'],
  ['kitchen', 'Küche', 'Nur Küchenbildschirm und Ausgabe'], ['driver', 'Fahrer', 'Nur eigene Touren, Live-Standort'],
];

export default function Team({ rid, me, members }: { rid: string; me: string; members: { id: string; user_id: string; role: Role; display_name: string | null; email: string }[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  const [device, setDevice] = useState(false);
  return (
    <main className="gutter mx-auto flex w-full max-w-3xl flex-col gap-4 py-4">
      <h1 className="font-display text-2xl font-extrabold">Team</h1>
      <section className="card p-4">
        <h2 className="font-display text-lg font-extrabold">Person hinzufügen</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" action={fd => start(async () => {
          const r = await inviteMember(rid, { email: String(fd.get('email')), name: String(fd.get('name')), role: String(fd.get('role')), password: device ? String(fd.get('password')) : '' });
          setMsg(r.error ? { ok: false, t: r.error } : { ok: true, t: r.ok! });
        })}>
          <label className="flex flex-col gap-1"><span className="label">Name</span><input name="name" className="input" placeholder="z. B. Ali oder Küche-Tablet" /></label>
          <label className="flex flex-col gap-1"><span className="label">E-Mail</span><input name="email" type="email" required className="input" /></label>
          <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Rolle</span>
            <select name="role" className="input" defaultValue="staff">{ROLES.map(([k, l, d]) => <option key={k} value={k}>{l} – {d}</option>)}</select></label>
          <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" className="h-5 w-5" checked={device} onChange={e => setDevice(e.target.checked)} />Gerät ohne E-Mail-Postfach (z. B. Küchen-Tablet): Passwort direkt festlegen</label>
          {device && <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Passwort (mind. 8 Zeichen)</span><input name="password" type="text" minLength={8} className="input" autoComplete="new-password" /></label>}
          <button className="btn btn-brand sm:col-span-2" disabled={pending}>{device ? 'Konto anlegen' : 'Einladung senden'}</button>
        </form>
        {msg && <p className={`mt-2 text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-bad'}`}>{msg.t}</p>}
      </section>
      <section className="card divide-y divide-line">
        {members.map(m => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1"><b>{m.display_name || m.email}</b><span className="block truncate text-sm text-muted">{m.email}</span></div>
            {m.user_id === me ? <span className="pill bg-surface-2">Sie · Inhaber</span> : <>
              <select className="input min-h-9 w-auto py-1" defaultValue={m.role} onChange={e => start(async () => { const r = await updateMember(rid, m.id, e.target.value); setMsg(r.error ? { ok: false, t: r.error } : { ok: true, t: 'Rolle geändert' }); })}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <button className="btn btn-ghost btn-sm" onClick={() => start(async () => { await updateMember(rid, m.id, null); })}>Entfernen</button>
            </>}
          </div>
        ))}
      </section>
    </main>
  );
}
