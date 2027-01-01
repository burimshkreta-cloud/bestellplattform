import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Public order status for the customer's tracking page. Only the secret token gives access. */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!/^[a-f0-9]{36}$/.test(token)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const db = supabaseAdmin();
  const { data: o } = await db.from('orders')
    .select('id, restaurant_id, number, status, fulfillment, scheduled_for, promised_at, received_at, accepted_at, ready_at, out_for_delivery_at, completed_at, cancel_reason, customer_name, delivery_street, delivery_city, payment_method, payment_status, subtotal_cents, delivery_fee_cents, deposit_cents, total_cents, driver_id, created_at, order_items(number, name, quantity, unit_price_cents, modifiers, note, sort)')
    .eq('tracking_token', token).maybeSingle();
  if (!o) return NextResponse.json({ error: 'not found' }, { status: 404 });
  let driver: { lat: number; lng: number; updated_at: string } | null = null;
  if (o.status === 'out_for_delivery' && o.driver_id) {
    const { data: m } = await db.from('memberships').select('user_id').eq('id', o.driver_id).maybeSingle();
    if (m) {
      const { data: p } = await db.from('driver_positions').select('lat, lng, updated_at').eq('user_id', m.user_id).eq('restaurant_id', o.restaurant_id).maybeSingle();
      // Only share fresh positions (last 5 minutes)
      if (p && Date.now() - new Date(p.updated_at).getTime() < 5 * 60000) driver = p;
    }
  }
  const { id: _id, restaurant_id: _r, driver_id: _d, ...pub } = o;
  void _id; void _r; void _d;
  return NextResponse.json({ ...pub, order_items: [...(o.order_items ?? [])].sort((a, b) => a.sort - b.sort), driver }, { headers: { 'Cache-Control': 'no-store' } });
}
