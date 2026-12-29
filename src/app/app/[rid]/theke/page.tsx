import { requireMember } from '@/lib/auth';
import { loadShop } from '@/lib/shop';
import Counter from './Counter';
export const metadata = { title: 'Theke' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireMember(rid, ['owner', 'manager', 'staff']);
  const shop = (await loadShop(r.slug))!;
  return <Counter rid={rid} items={shop.items} categories={shop.categories.map(c => ({ id: c.id, name: c.name }))}
    zones={shop.zones.map(z => ({ id: z.id, name: z.name, min: z.min_order_cents, fee: z.fee_cents }))}
    pickupMinutes={r.pickup_minutes} deliveryMinutes={r.delivery_minutes} />;
}
