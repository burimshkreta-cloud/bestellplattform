import { requireMember } from '@/lib/auth';
import MenuEditor from './MenuEditor';
export const metadata = { title: 'Speisekarte' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { db, role } = await requireMember(rid, ['owner', 'manager', 'staff']);
  const [cats, items, groups, options, links] = await Promise.all([
    db.from('menu_categories').select('*').eq('restaurant_id', rid).order('sort'),
    db.from('menu_items').select('*').eq('restaurant_id', rid).order('sort'),
    db.from('modifier_groups').select('*').eq('restaurant_id', rid).order('sort'),
    db.from('modifier_options').select('*').eq('restaurant_id', rid).order('sort'),
    db.from('item_modifier_groups').select('*').eq('restaurant_id', rid).order('sort'),
  ]);
  return <MenuEditor rid={rid} canEdit={role !== 'staff'} initial={{ cats: cats.data ?? [], items: items.data ?? [], groups: groups.data ?? [], options: options.data ?? [], links: links.data ?? [] }} />;
}
