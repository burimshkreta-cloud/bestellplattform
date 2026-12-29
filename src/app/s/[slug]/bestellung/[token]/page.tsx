import { notFound } from 'next/navigation';
import { loadShop } from '@/lib/shop';
import OrderStatus from '@/components/shop/OrderStatus';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false } };

export default async function StatusPage({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const shop = await loadShop(slug);
  if (!shop || !/^[a-f0-9]{36}$/.test(token)) notFound();
  const r = shop.restaurant;
  return <OrderStatus token={token} restaurant={{ slug: r.slug, name: r.name, phone: r.phone, street: r.street, city: r.city, timezone: r.timezone }} />;
}
