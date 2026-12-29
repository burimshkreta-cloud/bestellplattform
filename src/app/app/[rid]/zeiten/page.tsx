import { requireMember } from '@/lib/auth';
import Times from './Times';
export const metadata = { title: 'Zeiten & Gebiete' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { db } = await requireMember(rid, ['owner', 'manager']);
  const [h, c, z] = await Promise.all([
    db.from('opening_hours').select('*').eq('restaurant_id', rid),
    db.from('closures').select('*').eq('restaurant_id', rid).gte('date', new Date().toISOString().slice(0, 10)).order('date'),
    db.from('delivery_zones').select('*').eq('restaurant_id', rid).order('sort'),
  ]);
  return <Times rid={rid} hours={h.data ?? []} closures={c.data ?? []} zones={z.data ?? []} />;
}
