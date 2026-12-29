import { notFound } from 'next/navigation';
import Link from 'next/link';
import { loadShop } from '@/lib/shop';
import { APP_NAME } from '@/lib/env';

export default async function Impressum({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await loadShop(slug);
  if (!shop) notFound();
  const r = shop.restaurant;
  return (
    <main className="gutter mx-auto max-w-2xl py-10">
      <Link href={`/s/${r.slug}`} className="text-sm font-semibold underline">← Zur Speisekarte</Link>
      <h1 className="mt-6 font-display text-3xl font-extrabold">Impressum</h1>
      <div className="mt-4 whitespace-pre-line leading-relaxed">{r.impressum || `${r.name}\n${r.street ?? ''}\n${r.zip ?? ''} ${r.city ?? ''}\nTelefon: ${r.phone ?? ''}`}</div>
      <p className="mt-8 text-sm text-muted">Technischer Betrieb des Bestellsystems: {APP_NAME}. Verantwortlich für Angebot, Preise und Inhalte ist das oben genannte Restaurant.</p>
    </main>
  );
}
