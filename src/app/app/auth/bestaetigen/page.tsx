'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseBrowser } from '@/lib/supabase/browser';

/**
 * Landing page for invitation links. Supabase sends invited users back with the session
 * in the URL fragment (#access_token=…), which only the browser can read.
 */
export default function Confirm() {
  const [msg, setMsg] = useState('Einladung wird bestätigt …');
  useEffect(() => {
    const run = async () => {
      const q = new URLSearchParams(location.search);
      const h = new URLSearchParams(location.hash.slice(1));
      const raw = q.get('weiter') || '/app';
      const next = raw.startsWith('/app') ? raw : '/app';
      const db = supabaseBrowser();
      const err = h.get('error_description') || q.get('error_description');
      if (err) return setMsg(h.get('error_code') === 'otp_expired' ? 'Der Link ist abgelaufen oder wurde schon benutzt. Bitte lassen Sie sich neu einladen.' : `Fehler: ${err}`);
      let error: { message: string } | null = null;
      if (h.get('access_token') && h.get('refresh_token')) {
        ({ error } = await db.auth.setSession({ access_token: h.get('access_token')!, refresh_token: h.get('refresh_token')! }));
      } else if (q.get('code')) {
        ({ error } = await db.auth.exchangeCodeForSession(q.get('code')!));
      } else if (q.get('token_hash') && q.get('type')) {
        ({ error } = await db.auth.verifyOtp({ token_hash: q.get('token_hash')!, type: q.get('type') as 'invite' }));
      } else {
        const { data } = await db.auth.getSession();
        if (!data.session) return setMsg('Kein gültiger Einladungslink. Bitte neu einladen lassen.');
      }
      if (error) return setMsg('Der Link ist abgelaufen oder ungültig. Bitte lassen Sie sich neu einladen.');
      location.replace(next);
    };
    run();
  }, []);
  return (
    <main className="gutter grid min-h-full place-items-center py-10">
      <div className="card w-full max-w-sm p-6 text-center">
        <p className="font-semibold">{msg}</p>
        <Link className="btn btn-ghost mt-4" href="/app/login">Zur Anmeldung</Link>
      </div>
    </main>
  );
}
