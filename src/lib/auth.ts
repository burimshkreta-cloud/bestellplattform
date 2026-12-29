import 'server-only';
import { redirect, notFound } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import type { Role } from '@/lib/types';

export async function currentUser() {
  const db = await supabaseServer();
  const { data } = await db.auth.getUser();
  return data.user;
}

export async function myMemberships() {
  const db = await supabaseServer();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return [];
  const { data } = await db.from('memberships').select('id, role, restaurant_id, display_name, restaurants(id, name, slug, status)').eq('user_id', user.id);
  return data ?? [];
}

export async function isPlatformAdmin() {
  const db = await supabaseServer();
  const { data } = await db.rpc('is_platform_admin');
  return !!data;
}

/** Ensures the signed-in user belongs to the restaurant (and has one of `roles`). Returns role and restaurant. */
export async function requireMember(rid: string, roles?: Role[]) {
  const db = await supabaseServer();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/app/login');
  if (!/^[0-9a-f-]{36}$/.test(rid)) notFound();
  const [{ data: m }, admin] = await Promise.all([
    db.from('memberships').select('id, role, display_name').eq('user_id', user.id).eq('restaurant_id', rid).maybeSingle(),
    isPlatformAdmin(),
  ]);
  const role: Role | null = m?.role ?? (admin ? 'owner' : null);
  if (!role) notFound();
  if (roles && !roles.includes(role)) redirect(`/app/${rid}`);
  const { data: restaurant } = await db.from('restaurants').select('*').eq('id', rid).single();
  if (!restaurant) notFound();
  return { user, role, membershipId: m?.id ?? null, restaurant, db, isAdmin: admin };
}

export const ROLE_LABEL: Record<Role, string> = { owner: 'Inhaber', manager: 'Leitung', staff: 'Personal', kitchen: 'Küche', driver: 'Fahrer' };
