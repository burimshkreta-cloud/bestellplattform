import { requireMember } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import Team from './Team';
export const metadata = { title: 'Team' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { user } = await requireMember(rid, ['owner']);
  const admin = supabaseAdmin();
  const { data: ms } = await admin.from('memberships').select('id, user_id, role, display_name, created_at').eq('restaurant_id', rid).order('created_at');
  const emails = new Map<string, string>();
  await Promise.all((ms ?? []).map(async m => { const { data } = await admin.auth.admin.getUserById(m.user_id); if (data.user?.email) emails.set(m.user_id, data.user.email); }));
  return <Team rid={rid} me={user.id} members={(ms ?? []).map(m => ({ ...m, email: emails.get(m.user_id) ?? '' }))} />;
}
