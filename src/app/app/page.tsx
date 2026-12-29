import { redirect } from 'next/navigation';
import Link from 'next/link';
import { myMemberships, isPlatformAdmin, ROLE_LABEL } from '@/lib/auth';

export default async function AppHome() {
  const [ms, admin] = await Promise.all([myMemberships(), isPlatformAdmin()]);
  if (ms.length === 1 && !admin) redirect(`/app/${ms[0].restaurant_id}`);
  return (
    <main className="gutter mx-auto max-w-xl py-10">
      <h1 className="font-display text-3xl font-extrabold">Restaurant wählen</h1>
      <div className="mt-6 flex flex-col gap-2">
        {ms.map(m => (
          <Link key={m.id} href={`/app/${m.restaurant_id}`} className="card flex items-center justify-between p-4 font-semibold">
            {m.restaurants?.name}<span className="text-sm text-muted">{ROLE_LABEL[m.role]}</span>
          </Link>
        ))}
        {!ms.length && <p className="text-muted">Sie gehören noch zu keinem Restaurant. Bitten Sie den Inhaber um eine Einladung oder <Link className="underline" href="/app/registrieren">legen Sie ein Restaurant an</Link>.</p>}
        {admin && <Link href="/app/admin" className="btn btn-ghost mt-4">Plattform-Verwaltung</Link>}
      </div>
    </main>
  );
}
