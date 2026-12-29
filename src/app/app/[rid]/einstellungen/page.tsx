import QRCode from 'qrcode';
import { requireMember } from '@/lib/auth';
import { shopUrl, SITE_URL } from '@/lib/env';
import { stripe, stripeConfigured } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { defaultPrivacy } from '@/lib/legal';
import Settings from './Settings';
export const metadata = { title: 'Einstellungen' };
export const dynamic = 'force-dynamic';

export default async function Page({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ stripe?: string }> }) {
  const { rid } = await params;
  const sp = await searchParams;
  const { restaurant: r, role } = await requireMember(rid, ['owner', 'manager']);
  let charges = r.stripe_charges_enabled;
  // Coming back from Stripe onboarding: refresh the account state
  if (sp.stripe && r.stripe_account_id && stripeConfigured()) {
    try {
      const acc = await stripe().accounts.retrieve(r.stripe_account_id);
      charges = !!acc.charges_enabled;
      if (charges !== r.stripe_charges_enabled) await supabaseAdmin().from('restaurants').update({ stripe_charges_enabled: charges }).eq('id', rid);
    } catch { /* keep stored state */ }
  }
  const url = shopUrl(r.slug);
  const qr = await QRCode.toString(url, { type: 'svg', margin: 1, width: 220 });
  return <Settings r={{ ...r, stripe_charges_enabled: charges }} isOwner={role === 'owner'} shopUrl={url} qrSvg={qr} monitorUrl={`${SITE_URL}/monitor/${r.display_token}`}
    privacyTemplate={defaultPrivacy(r)} stripeReady={stripeConfigured()} />;
}
