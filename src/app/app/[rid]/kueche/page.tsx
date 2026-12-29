import { requireMember } from '@/lib/auth';
import Kitchen from './Kitchen';
export const metadata = { title: 'Küche' };
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireMember(rid, ['owner', 'manager', 'staff', 'kitchen']);
  return <Kitchen rid={rid} tz={r.timezone} lead={r.kitchen_lead_minutes} />;
}
