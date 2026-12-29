import Link from 'next/link';
import LoginForm from './LoginForm';
import { APP_NAME } from '@/lib/env';
export const metadata = { title: 'Anmelden' };
export default async function Login({ searchParams }: { searchParams: Promise<{ weiter?: string; fehler?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="gutter grid min-h-full place-items-center py-10">
      <div className="card w-full max-w-sm p-6">
        <p className="eyebrow">{APP_NAME}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold">Anmelden</h1>
        <p className="mt-1 text-sm text-muted">Für Inhaber, Personal, Küche und Fahrer.</p>
        <LoginForm next={sp.weiter?.startsWith('/app') ? sp.weiter : '/app'} />
        <p className="mt-6 text-sm text-muted">Neues Restaurant? <Link className="font-semibold text-fg underline" href="/app/registrieren">Kostenlos testen</Link></p>
      </div>
    </main>
  );
}
