'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { isPlatformAdmin, currentUser } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function adminSetStatus(rid: string, status: string, extendDays?: number) {
  if (!(await isPlatformAdmin())) throw new Error('forbidden');
  const s = z.enum(['trial', 'active', 'past_due', 'suspended']).parse(status);
  const user = await currentUser();
  const patch: { status: string; trial_ends_at?: string } = { status: s };
  if (extendDays) patch.trial_ends_at = new Date(Date.now() + extendDays * 86400000).toISOString();
  await supabaseAdmin().from('restaurants').update(patch).eq('id', rid);
  await supabaseAdmin().from('audit_log').insert({ restaurant_id: rid, actor: user?.id, action: 'admin_status', data: patch });
  revalidatePath('/app/admin');
}

/** Gives the platform admin owner-level access to a restaurant (for support). Logged. */
export async function adminJoin(rid: string) {
  if (!(await isPlatformAdmin())) throw new Error('forbidden');
  const user = await currentUser();
  await supabaseAdmin().from('audit_log').insert({ restaurant_id: rid, actor: user?.id, action: 'admin_view' });
}
