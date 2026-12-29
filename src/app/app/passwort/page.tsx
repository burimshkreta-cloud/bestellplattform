'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

/** Set a password after accepting an invitation or a reset link. */
export default function SetPassword() {
  const [pw, setPw] = useState(''); const [msg, setMsg] = useState<string | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setMsg('Mindestens 8 Zeichen.');
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    if (error) return setMsg('Der Link ist abgelaufen. Bitte neu einladen lassen.');
    location.href = '/app';
  }
  return (
    <main className="gutter grid min-h-full place-items-center py-10">
      <form onSubmit={save} className="card flex w-full max-w-sm flex-col gap-3 p-6">
        <h1 className="font-display text-2xl font-extrabold">Passwort festlegen</h1>
        <input className="input" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Neues Passwort" />
        <button className="btn btn-brand">Speichern und weiter</button>
        {msg && <p className="text-sm font-semibold text-bad">{msg}</p>}
      </form>
    </main>
  );
}
