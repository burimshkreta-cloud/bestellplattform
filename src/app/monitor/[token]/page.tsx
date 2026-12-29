import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import Monitor from './Monitor';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Abholmonitor', robots: { index: false } };

/** Pickup display for a TV in the dining room. Shows order numbers only, no names. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{32}$/.test(token)) notFound();
  const { data: r } = await supabaseAdmin().from('restaurants').select('name').eq('display_token', token).maybeSingle();
  if (!r) notFound();
  return <Monitor token={token} name={r.name} />;
}
