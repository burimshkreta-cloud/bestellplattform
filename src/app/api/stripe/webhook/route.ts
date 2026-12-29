import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';

const STATUS_MAP: Record<string, 'active' | 'past_due' | 'suspended'> = { active: 'active', trialing: 'active', past_due: 'past_due', unpaid: 'past_due', canceled: 'suspended', incomplete_expired: 'suspended', paused: 'suspended' };

/**
 * One endpoint for both Stripe webhooks:
 *  - platform events (subscriptions of restaurants)  → STRIPE_WEBHOOK_SECRET
 *  - Connect events (online payments of customers)    → STRIPE_CONNECT_WEBHOOK_SECRET
 */
export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';
  let event: Stripe.Event | null = null;
  for (const secret of [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_CONNECT_WEBHOOK_SECRET].filter(Boolean) as string[]) {
    try { event = stripe().webhooks.constructEvent(body, sig, secret); break; } catch { /* try next */ }
  }
  if (!event) return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
  const db = supabaseAdmin();
  const { error: dup } = await db.from('stripe_events').insert({ id: event.id, type: event.type });
  if (dup) return NextResponse.json({ received: true, duplicate: true });

  try {
    if (event.account) await handleConnect(event, db);
    else await handlePlatform(event, db);
  } catch (e) {
    console.error('webhook failed', event.type, e);
    await db.from('stripe_events').delete().eq('id', event.id); // let Stripe retry
    return NextResponse.json({ error: 'handler failed' }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}

async function handleConnect(event: Stripe.Event, db: ReturnType<typeof supabaseAdmin>) {
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const s = event.data.object as Stripe.Checkout.Session;
    const orderId = s.metadata?.order_id;
    if (!orderId || s.payment_status !== 'paid') return;
    const { data: o } = await db.from('orders').select('id, status, restaurant_id, restaurants(stripe_account_id)').eq('id', orderId).maybeSingle();
    if (!o || (o.restaurants as unknown as { stripe_account_id: string | null })?.stripe_account_id !== event.account) return;
    await db.from('orders').update({ payment_status: 'paid', stripe_payment_intent_id: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? null }).eq('id', orderId);
    if (o.status === 'awaiting_payment') await db.rpc('transition_order', { p_order: orderId, p_to: 'received', p_meta: { paid: true } });
    else if (o.status === 'cancelled' || o.status === 'rejected') await db.from('orders').update({ payment_status: 'refund_due' }).eq('id', orderId);
  } else if (event.type === 'checkout.session.expired') {
    const orderId = (event.data.object as Stripe.Checkout.Session).metadata?.order_id;
    if (orderId) { const { data: o } = await db.from('orders').select('status').eq('id', orderId).maybeSingle(); if (o?.status === 'awaiting_payment') await db.rpc('transition_order', { p_order: orderId, p_to: 'cancelled', p_meta: { reason: 'Zahlung abgebrochen' } }); }
  } else if (event.type === 'account.updated') {
    const a = event.data.object as Stripe.Account;
    await db.from('restaurants').update({ stripe_charges_enabled: !!a.charges_enabled }).eq('stripe_account_id', a.id);
  }
}

async function handlePlatform(event: Stripe.Event, db: ReturnType<typeof supabaseAdmin>) {
  const upsertSub = async (sub: Stripe.Subscription) => {
    const rid = sub.metadata?.restaurant_id;
    if (!rid) return;
    const item = sub.items.data[0];
    await db.from('subscriptions').upsert({
      restaurant_id: rid, stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer.id, stripe_subscription_id: sub.id,
      price_id: item?.price.id ?? null, status: sub.status, cancel_at_period_end: sub.cancel_at_period_end,
      current_period_end: item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null, updated_at: new Date().toISOString(),
    });
    const st = STATUS_MAP[sub.status];
    if (st) await db.from('restaurants').update({ status: st }).eq('id', rid);
  };
  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.mode === 'subscription' && s.subscription) await upsertSub(await stripe().subscriptions.retrieve(typeof s.subscription === 'string' ? s.subscription : s.subscription.id));
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await upsertSub(event.data.object as Stripe.Subscription);
      break;
    case 'invoice.payment_failed': {
      const inv = event.data.object as Stripe.Invoice;
      const subId = (inv.parent?.subscription_details?.subscription ?? null) as string | Stripe.Subscription | null;
      if (subId) await upsertSub(await stripe().subscriptions.retrieve(typeof subId === 'string' ? subId : subId.id));
      break;
    }
  }
}
