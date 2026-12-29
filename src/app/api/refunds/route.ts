import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { processRefunds } from '@/lib/refunds';

/** Called by the dashboard after rejecting/cancelling an order that was paid online. */
export async function POST(req: Request) {
  const { orderId } = z.object({ orderId: z.string().uuid() }).parse(await req.json());
  const db = await supabaseServer();
  const { data: o } = await db.from('orders').select('id, restaurant_id').eq('id', orderId).maybeSingle(); // RLS: only members see it
  if (!o) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const { data: ok } = await db.rpc('has_role', { rid: o.restaurant_id, roles: ['owner', 'manager', 'staff'] });
  if (!ok) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  return NextResponse.json({ refunded: await processRefunds({ orderId }) });
}
