import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { stripe, stripeConfigured } from '@/lib/stripe';

/** Refunds online payments of rejected/cancelled orders (payment_status = refund_due). */
export async function processRefunds(filter: { orderId?: string; restaurantId?: string } = {}) {
  if (!stripeConfigured()) return 0;
  const db = supabaseAdmin();
  let q = db.from('orders').select('id, restaurant_id, stripe_payment_intent_id, restaurants(stripe_account_id)').eq('payment_status', 'refund_due').limit(50);
  if (filter.orderId) q = q.eq('id', filter.orderId);
  if (filter.restaurantId) q = q.eq('restaurant_id', filter.restaurantId);
  const { data } = await q;
  let n = 0;
  for (const o of data ?? []) {
    const acct = (o.restaurants as unknown as { stripe_account_id: string | null } | null)?.stripe_account_id;
    if (!o.stripe_payment_intent_id || !acct) continue;
    try {
      await stripe().refunds.create({ payment_intent: o.stripe_payment_intent_id, reason: 'requested_by_customer', metadata: { order_id: o.id } }, { stripeAccount: acct, idempotencyKey: `refund-${o.id}` });
      await db.from('orders').update({ payment_status: 'refunded' }).eq('id', o.id);
      await db.from('audit_log').insert({ restaurant_id: o.restaurant_id, action: 'refund', entity: 'order', entity_id: o.id });
      n++;
    } catch (e) { console.error('refund failed', o.id, e); }
  }
  return n;
}
