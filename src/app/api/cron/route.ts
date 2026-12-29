import { NextResponse } from 'next/server';
import { serverEnv } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { processRefunds } from '@/lib/refunds';

/** Runs every few minutes (Netlify scheduled function): refunds, overdue subscriptions, data retention. */
export async function POST(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${serverEnv('CRON_SECRET')}`) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const db = supabaseAdmin();
  const refunded = await processRefunds();
  // past_due for more than 7 days → shop paused
  const { data: overdue } = await db.from('subscriptions').select('restaurant_id').eq('status', 'past_due').lt('updated_at', new Date(Date.now() - 7 * 86400000).toISOString());
  for (const s of overdue ?? []) await db.from('restaurants').update({ status: 'suspended' }).eq('id', s.restaurant_id).eq('status', 'past_due');
  // GDPR: remove customers without an order for 24 months, anonymise their old orders
  const cutoff = new Date(Date.now() - 730 * 86400000).toISOString();
  const { data: old } = await db.from('customers').select('id').lt('last_order_at', cutoff).limit(500);
  if (old?.length) {
    const ids = old.map(c => c.id);
    await db.from('orders').update({ customer_name: null, customer_phone: null, customer_email: null, delivery_street: null, note: null }).in('customer_id', ids);
    await db.from('customers').delete().in('id', ids);
  }
  return NextResponse.json({ refunded, suspended: overdue?.length ?? 0, deletedCustomers: old?.length ?? 0 });
}
