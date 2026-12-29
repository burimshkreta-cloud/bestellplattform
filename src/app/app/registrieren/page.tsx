import SignupForm from './SignupForm';
import { APP_NAME } from '@/lib/env';
export const metadata = { title: 'Restaurant registrieren' };
export default function Page() {
  return (
    <main className="gutter mx-auto grid min-h-full max-w-5xl items-center gap-8 py-10 lg:grid-cols-2">
      <div>
        <p className="eyebrow">{APP_NAME}</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-tight">14 Tage kostenlos testen</h1>
        <ul className="mt-4 flex flex-col gap-2 text-muted">
          <li>✓ Eigener Online-Shop ohne Provision</li><li>✓ Küchenbildschirm statt Zettel</li><li>✓ Theken- und Telefonbestellungen in Sekunden</li><li>✓ Lieferung mit Fahrer-App und Live-Standort</li><li>✓ Keine Kreditkarte nötig, endet automatisch</li>
        </ul>
      </div>
      <SignupForm />
    </main>
  );
}
