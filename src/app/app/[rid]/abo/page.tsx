import { requireMember } from '@/lib/auth';
import { stripeConfigured } from '@/lib/stripe';
import Billing from './Billing';
export const metadata = { title: 'Abo' };
export const dynamic = 'force-dynamic';
export default async function Page({ params, searchParams }: { params: Promise<{ rid: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { rid } = await params; const sp = await searchParams;
  const { restaurant: r, db } = await requireMember(rid, ['owner']);
  const { data: sub } = await db.from('subscriptions').select('*').eq('restaurant_id', rid).maybeSingle();
  return <Billing rid={rid} status={r.status} trialEnds={r.trial_ends_at} sub={sub} ok={!!sp.ok} ready={stripeConfigured()}
    prices={{ monthly: process.env.NEXT_PUBLIC_PRICE_MONTHLY_LABEL || '89 € / Monat', yearly: process.env.NEXT_PUBLIC_PRICE_YEARLY_LABEL || '890 € / Jahr' }} />;
}
