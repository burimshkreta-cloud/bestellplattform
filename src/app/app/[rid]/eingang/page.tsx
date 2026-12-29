import { requireMember } from '@/lib/auth';
import Inbox from './Inbox';
export const metadata = { title: 'Eingang' };
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r } = await requireMember(rid, ['owner', 'manager', 'staff']);
  return <Inbox rid={rid} tz={r.timezone} pickupMinutes={r.pickup_minutes} deliveryMinutes={r.delivery_minutes} autoReject={r.auto_reject_minutes} accepting={r.accepting_orders} pauseUntil={r.pause_until} />;
}
