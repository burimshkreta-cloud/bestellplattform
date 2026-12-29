import { requireMember } from '@/lib/auth';
import Drivers from './Drivers';
export const metadata = { title: 'Fahrer' };
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { role, membershipId, db, user } = await requireMember(rid, ['owner', 'manager', 'staff', 'driver']);
  const { data: team } = await db.from('memberships').select('id, display_name, role, user_id').eq('restaurant_id', rid);
  return <Drivers rid={rid} role={role} me={membershipId} userId={user.id}
    drivers={(team ?? []).filter(t => t.role === 'driver' || t.role === 'owner' || t.role === 'staff' || t.role === 'manager').map(t => ({ id: t.id, name: t.display_name || (t.role === 'driver' ? 'Fahrer' : 'Personal'), role: t.role, user_id: t.user_id }))} />;
}
