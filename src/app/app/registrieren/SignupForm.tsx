'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { register } from './actions';
import { supabaseBrowser } from '@/lib/supabase/browser';

export default function SignupForm() {
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form className="card grid gap-3 p-6 sm:grid-cols-2" action={fd => start(async () => {
      setErr(null);
      const v = Object.fromEntries(fd.entries()) as Record<string, string>;
      const res = await register({ ...v, terms: v.terms === 'on' });
      if (res.error) return setErr(res.error);
      const { error } = await supabaseBrowser().auth.signInWithPassword({ email: v.email.trim().toLowerCase(), password: v.password });
      if (error) return setErr('Konto angelegt. Bitte jetzt anmelden.');
      location.href = `/app/${res.rid}/einrichtung`;
    })}>
      <h2 className="font-display text-2xl font-extrabold sm:col-span-2">Restaurant anlegen</h2>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Name des Restaurants</span><input name="restaurant" required className="input" placeholder="z. B. Bodrum Grill-House" /></label>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Straße</span><input name="street" className="input" /></label>
      <label className="flex flex-col gap-1"><span className="label">PLZ</span><input name="zip" className="input" inputMode="numeric" /></label>
      <label className="flex flex-col gap-1"><span className="label">Ort</span><input name="city" required className="input" /></label>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Telefon des Restaurants</span><input name="phone" className="input" inputMode="tel" /></label>
      <label className="flex flex-col gap-1"><span className="label">Ihr Name</span><input name="name" required className="input" autoComplete="name" /></label>
      <label className="flex flex-col gap-1"><span className="label">E-Mail</span><input name="email" type="email" required className="input" autoComplete="email" /></label>
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="label">Passwort (mind. 8 Zeichen)</span><input name="password" type="password" minLength={8} required className="input" autoComplete="new-password" /></label>
      <label className="flex items-start gap-2 text-sm sm:col-span-2"><input name="terms" type="checkbox" className="mt-0.5 h-5 w-5" required />Ich akzeptiere die <a className="underline" href="/agb" target="_blank">AGB</a> und den <a className="underline" href="/avv" target="_blank">Vertrag zur Auftragsverarbeitung</a>.</label>
      <button className="btn btn-brand sm:col-span-2" disabled={pending}>{pending ? 'Wird angelegt …' : 'Kostenlos starten'}</button>
      {err && <p className="text-sm font-semibold text-bad sm:col-span-2" role="alert">{err}</p>}
      <p className="text-sm text-muted sm:col-span-2">Schon dabei? <Link className="underline" href="/app/login">Anmelden</Link></p>
    </form>
  );
}
