import Link from 'next/link';
import { OPERATOR } from '@/lib/operator';
export const dynamic = 'force-static';
export const metadata = { title: 'Impressum' };
export default function Page() {
  return (
    <main className="gutter mx-auto max-w-3xl py-10 leading-relaxed">
      <Link href="/" className="text-sm font-semibold underline">← Startseite</Link>
      <h1 className="mt-6 font-display text-3xl font-extrabold">Impressum</h1>
      <p className="mt-4 whitespace-pre-line">{`${OPERATOR.name}\nInhaber: ${OPERATOR.owner}\n${OPERATOR.street}\n${OPERATOR.city}\n\nTelefon: ${OPERATOR.phone}\nE-Mail: ${OPERATOR.email}\n${OPERATOR.vat}`}</p>
      <p className="mt-4 text-sm text-muted">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV: {OPERATOR.owner}, Anschrift wie oben.</p>
    </main>
  );
}
