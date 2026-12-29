import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireMember } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import { SITE_URL } from '@/lib/env';

export async function POST(req: Request) {
  const { rid } = z.object({ rid: z.string().uuid() }).parse(await req.json());
  const { db } = await requireMember(rid, ['owner']);
  const { data: sub } = await db.from('subscriptions').select('stripe_customer_id').eq('restaurant_id', rid).maybeSingle();
  if (!sub?.stripe_customer_id) return NextResponse.json({ error: 'Noch kein Abo vorhanden.' }, { status: 400 });
  const s = await stripe().billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: `${SITE_URL}/app/${rid}/abo`, locale: 'de' });
  return NextResponse.json({ url: s.url });
}
