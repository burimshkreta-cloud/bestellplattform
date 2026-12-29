'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

export default function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const db = supabaseBrowser();
  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) { setMsg({ ok: false, text: 'E-Mail oder Passwort stimmt nicht.' }); setBusy(false); return; }
    window.location.href = next;
  }
  async function magic() {
    if (!email) return setMsg({ ok: false, text: 'Bitte zuerst die E-Mail eintragen.' });
    setBusy(true);
    const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/app/auth/callback?weiter=${encodeURIComponent(next)}`, shouldCreateUser: false } });
    setBusy(false);
    setMsg(error ? { ok: false, text: 'Der Link konnte nicht gesendet werden. Ist die E-Mail registriert?' } : { ok: true, text: 'Link gesendet. Bitte E-Mail öffnen und auf den Link tippen.' });
  }
  return (
    <form onSubmit={login} className="mt-6 flex flex-col gap-3">
      <label className="flex flex-col gap-1"><span className="label">E-Mail</span><input className="input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="flex flex-col gap-1"><span className="label">Passwort</span><input className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="btn btn-brand mt-1" disabled={busy}>Anmelden</button>
      <button type="button" className="btn btn-ghost" onClick={magic} disabled={busy}>Anmelde-Link per E-Mail</button>
      {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-ok' : 'text-bad'}`}>{msg.text}</p>}
    </form>
  );
}
