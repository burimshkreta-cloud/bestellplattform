import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { OrderInput, OrderError, placeOnlineOrder } from '@/lib/orders';
import { rateLimit } from '@/lib/rate-limit';
import { normalizePhone } from '@/lib/phone';

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 }); }
  const parsed = OrderInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Bitte die Angaben prüfen.' }, { status: 400 });
  }
  const h = await headers();
  const ip = (h.get('x-nf-client-connection-ip') || h.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  const okIp = await rateLimit(`order:ip:${ip}`, 8, 600);
  const okPhone = await rateLimit(`order:phone:${normalizePhone(parsed.data.customer.phone)}`, 5, 600);
  if (!okIp || !okPhone) return NextResponse.json({ error: 'Zu viele Bestellungen in kurzer Zeit. Bitte rufen Sie uns an.' }, { status: 429 });
  try {
    return NextResponse.json(await placeOnlineOrder(parsed.data));
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 422 });
    console.error('order failed', e);
    return NextResponse.json({ error: 'Die Bestellung konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder rufen Sie an.' }, { status: 500 });
  }
}
