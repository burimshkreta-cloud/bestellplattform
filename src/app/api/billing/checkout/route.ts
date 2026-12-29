import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireMember } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import { serverEnv, SITE_URL } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Starts the subscription checkout for a restaurant owner. */
export async function POST(req: Request) {
  const { rid, plan } = z.object({ rid: z.string().uuid(), plan: z.enum(['monthly', 'yearly']) }).parse(await req.json());
  const { restaurant: r, user, db } = await requireMember(rid, ['owner']);
  const { data: sub } = await db.from('subscriptions').select('stripe_customer_id').eq('restaurant_id', rid).maybeSingle();
  let customer = sub?.stripe_customer_id;
  if (!customer) {
    const c = await stripe().customers.create({ email: r.email ?? user.email ?? undefined, name: r.legal_name || r.name, address: { line1: r.street ?? undefined, postal_code: r.zip ?? undefined, city: r.city ?? undefined, country: 'DE' }, metadata: { restaurant_id: rid }, preferred_locales: ['de'] });
    customer = c.id;
    await supabaseAdmin().from('subscriptions').upsert({ restaurant_id: rid, stripe_customer_id: customer });
  }
  const session = await stripe().checkout.sessions.create({
    mode: 'subscription', customer, locale: 'de',
    line_items: [{ price: serverEnv(plan === 'monthly' ? 'STRIPE_PRICE_MONTHLY' : 'STRIPE_PRICE_YEARLY'), quantity: 1 }],
    subscription_data: { metadata: { restaurant_id: rid } },
    metadata: { restaurant_id: rid },
    tax_id_collection: { enabled: true }, customer_update: { name: 'auto', address: 'auto' }, billing_address_collection: 'required',
    allow_promotion_codes: true,
    success_url: `${SITE_URL}/app/${rid}/abo?ok=1`, cancel_url: `${SITE_URL}/app/${rid}/abo`,
  });
  return NextResponse.json({ url: session.url });
}
