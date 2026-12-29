import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireMember } from '@/lib/auth';
import { stripe, stripeConfigured } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { SITE_URL } from '@/lib/env';

/** Creates (or resumes) the restaurant's own Stripe account for online payments and returns the onboarding link. */
export async function POST(req: Request) {
  if (!stripeConfigured()) return NextResponse.json({ error: 'Stripe ist nicht konfiguriert.' }, { status: 503 });
  const { rid } = z.object({ rid: z.string().uuid() }).parse(await req.json());
  const { restaurant: r, user } = await requireMember(rid, ['owner']);
  let account = r.stripe_account_id;
  if (!account) {
    const acc = await stripe().accounts.create({
      country: 'DE', email: r.email ?? user.email ?? undefined,
      controller: { stripe_dashboard: { type: 'full' }, fees: { payer: 'account' }, losses: { payments: 'stripe' } },
      business_profile: { name: r.name, mcc: '5814', url: `${SITE_URL}/s/${r.slug}` },
      metadata: { restaurant_id: r.id },
    });
    account = acc.id;
    await supabaseAdmin().from('restaurants').update({ stripe_account_id: account }).eq('id', rid);
  }
  const link = await stripe().accountLinks.create({
    account, type: 'account_onboarding',
    refresh_url: `${SITE_URL}/app/${rid}/einstellungen?stripe=refresh`,
    return_url: `${SITE_URL}/app/${rid}/einstellungen?stripe=return`,
  });
  return NextResponse.json({ url: link.url });
}
