'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireMember } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { SITE_URL } from '@/lib/env';

const inviteRedirect = `${SITE_URL}/app/auth/bestaetigen?weiter=/app/passwort`;
const Role = z.enum(['owner', 'manager', 'staff', 'kitchen', 'driver']);

/** Invites a person by e-mail (or adds an existing user) to the restaurant. Optional password for shared kitchen tablets. */
export async function inviteMember(rid: string, raw: { email: string; name: string; role: string; password?: string }) {
  await requireMember(rid, ['owner']);
  const input = z.object({ email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail.'), name: z.string().trim().max(60), role: Role, password: z.string().min(8, 'Passwort mindestens 8 Zeichen').max(72).optional().or(z.literal('')) }).safeParse(raw);
  if (!input.success) return { error: input.error.issues[0].message };
  const { email, name, role, password } = input.data;
  const admin = supabaseAdmin();
  let userId: string | undefined;
  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = list?.users.find(u => u.email?.toLowerCase() === email);
  userId = existing?.id;
  let resent = false;
  if (existing && !existing.last_sign_in_at && !password) {
    // Invited before but never signed in (e.g. old or broken link): send the invitation again.
    const { error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: inviteRedirect, data: { name } });
    if (error) return { error: 'Einladung konnte nicht erneut gesendet werden: ' + error.message };
    resent = true;
  }
  if (!userId) {
    if (password) {
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
      if (error) return { error: 'Konto konnte nicht angelegt werden: ' + error.message };
      userId = data.user.id;
    } else {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: inviteRedirect, data: { name } });
      if (error) return { error: 'Einladung konnte nicht gesendet werden: ' + error.message };
      userId = data.user.id;
    }
  }
  const { error } = await admin.from('memberships').upsert({ user_id: userId, restaurant_id: rid, role, display_name: name || null }, { onConflict: 'user_id,restaurant_id' });
  if (error) return { error: error.message };
  revalidatePath(`/app/${rid}/team`);
  return { ok: password ? 'Konto angelegt. Anmeldung mit E-Mail und Passwort.' : resent ? 'Einladung erneut gesendet.' : existing ? 'Zum Restaurant hinzugefügt. Anmeldung mit dem bestehenden Konto.' : 'Einladung per E-Mail gesendet.' };
}

export async function updateMember(rid: string, membershipId: string, role: string | null) {
  const { user } = await requireMember(rid, ['owner']);
  const admin = supabaseAdmin();
  const { data: m } = await admin.from('memberships').select('user_id, role').eq('id', membershipId).eq('restaurant_id', rid).maybeSingle();
  if (!m) return { error: 'Nicht gefunden.' };
  if (m.user_id === user.id) return { error: 'Die eigene Rolle kann nicht geändert werden.' };
  if (role === null) await admin.from('memberships').delete().eq('id', membershipId);
  else await admin.from('memberships').update({ role: Role.parse(role) }).eq('id', membershipId);
  revalidatePath(`/app/${rid}/team`);
  return { ok: 'Gespeichert' };
}
