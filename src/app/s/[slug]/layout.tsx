import { notFound } from 'next/navigation';
import { loadShop } from '@/lib/shop';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await loadShop(slug);
  if (!shop) return {};
  const r = shop.restaurant;
  return {
    title: { absolute: `${r.name} · Online bestellen` },
    description: `${r.name}, ${r.street ?? ''} ${r.city ?? ''}: online bestellen zum Abholen${r.delivery_enabled ? ' oder Liefern' : ''}.`,
    openGraph: { title: `${r.name} · Online bestellen`, type: 'website' },
    robots: r.setup_complete ? undefined : { index: false },
  };
}

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await loadShop(slug);
  if (!shop) notFound();
  const brand = /^#[0-9a-f]{6}$/i.test(shop.restaurant.brand_color) ? shop.restaurant.brand_color : '#9bbd2a';
  // Pick readable text on the brand color
  const n = parseInt(brand.slice(1), 16); const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return <div style={{ ['--brand' as string]: brand, ['--brand-ink' as string]: lum > 0.6 ? '#15190a' : '#ffffff' }}>{children}</div>;
}
