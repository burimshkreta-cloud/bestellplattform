import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
export async function GET(_r: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[a-f0-9]{32}$/.test(token)) return NextResponse.json({}, { status: 404 });
  const db = supabaseAdmin();
  const { data: r } = await db.from('restaurants').select('id').eq('display_token', token).maybeSingle();
  if (!r) return NextResponse.json({}, { status: 404 });
  const { data } = await db.from('orders').select('number, status, fulfillment, ready_at').eq('restaurant_id', r.id).in('status', ['received', 'accepted', 'ready']).neq('fulfillment', 'delivery').gte('created_at', new Date(Date.now() - 12 * 3600000).toISOString()).order('number');
  const rows = data ?? [];
  return NextResponse.json({ prep: rows.filter(o => o.status !== 'ready').map(o => o.number), ready: rows.filter(o => o.status === 'ready').map(o => o.number) }, { headers: { 'Cache-Control': 'no-store' } });
}
