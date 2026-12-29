import { notFound } from 'next/navigation';
import Link from 'next/link';
import { loadShop } from '@/lib/shop';
import { defaultPrivacy } from '@/lib/legal';

export default async function Datenschutz({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await loadShop(slug);
  if (!shop) notFound();
  const r = shop.restaurant;
  return (
    <main className="gutter mx-auto max-w-2xl py-10">
      <Link href={`/s/${r.slug}`} className="text-sm font-semibold underline">← Zur Speisekarte</Link>
      <h1 className="mt-6 font-display text-3xl font-extrabold">Datenschutzerklärung</h1>
      <div className="mt-4 whitespace-pre-line leading-relaxed">{r.privacy || defaultPrivacy(r)}</div>
    </main>
  );
}
