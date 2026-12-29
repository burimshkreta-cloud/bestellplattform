import { requireMember } from '@/lib/auth';
import { SITE_URL } from '@/lib/env';
import Pass from './Pass';
export const metadata = { title: 'Ausgabe' };
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant: r, role } = await requireMember(rid, ['owner', 'manager', 'staff', 'kitchen']);
  return <Pass rid={rid} tz={r.timezone} monitorUrl={role === 'owner' || role === 'manager' ? `${SITE_URL}/monitor/${r.display_token}` : null} />;
}
