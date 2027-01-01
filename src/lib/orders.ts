import 'server-only';
import { z } from 'zod';
import { loadShop, shopAvailability } from '@/lib/shop';
import { priceCart, CartError } from '@/lib/pricing';
import { isOpenNow, isValidSlot } from '@/lib/hours';
import { normalizePhone, isPlausiblePhone } from '@/lib/phone';
import { eur } from '@/lib/money';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { stripe } from '@/lib/stripe';
import { shopUrl } from '@/lib/env';
import type { Json } from '@/lib/database.types';

export const OrderInput = z.object({
  slug: z.string().min(1).max(80),
  fulfillment: z.enum(['pickup', 'delivery', 'dine_in']),
  cart: z.array(z.object({ itemId: z.string().uuid(), qty: z.number().int().min(1).max(50), optionIds: z.array(z.string().uuid()).max(40), note: z.string().max(140).optional() })).min(1).max(60),
  customer: z.object({ name: z.string().trim().min(2, 'Bitte Ihren Namen angeben.').max(80), phone: z.string().trim().max(30), email: z.string().trim().email('Bitte eine gültige E-Mail angeben.').max(120).optional().or(z.literal('')) }),
  delivery: z.object({ street: z.string().trim().max(120), zip: z.string().trim().max(10).optional(), zoneId: z.string().uuid().nullable() }).optional(),
  when: z.union([z.literal('asap'), z.string().datetime()]),
  payment: z.enum(['cash', 'card_on_site', 'online']),
  note: z.string().trim().max(400).optional(),
  idempotencyKey: z.string().min(8).max(80),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});
export type OrderInputT = z.infer<typeof OrderInput>;

export class OrderError extends Error {}

export async function placeOnlineOrder(input: OrderInputT) {
  const shop = await loadShop(input.slug);
  if (!shop) throw new OrderError('Restaurant nicht gefunden.');
  const r = shop.restaurant;
  const avail = shopAvailability(r);
  if (!avail.ok) throw new OrderError(avail.reason!);
  const f = input.fulfillment;
  if ((f === 'pickup' && !r.pickup_enabled) || (f === 'delivery' && !r.delivery_enabled) || f === 'dine_in') throw new OrderError('Diese Bestellart ist nicht verfügbar.');
  if (!isPlausiblePhone(input.customer.phone)) throw new OrderError('Bitte eine Telefonnummer angeben, falls wir Rückfragen haben.');

  const kind = f === 'delivery' ? 'delivery' : 'pickup';
  const now = new Date();
  let scheduled: string | null = null;
  if (input.when === 'asap') {
    if (!isOpenNow(now, r.timezone, kind, shop.hours, shop.closures, r.last_order_buffer_minutes)) throw new OrderError('Wir haben gerade geschlossen. Bitte eine Uhrzeit wählen.');
  } else {
    const lead = (f === 'delivery' ? r.delivery_minutes[0] : r.pickup_minutes[0]) ?? 20;
    if (!isValidSlot(input.when, now, r.timezone, kind, shop.hours, shop.closures, lead)) throw new OrderError('Diese Uhrzeit ist nicht mehr verfügbar. Bitte eine andere wählen.');
    scheduled = new Date(input.when).toISOString();
  }

  let zone: (typeof shop.zones)[number] | undefined;
  if (f === 'delivery') {
    zone = shop.zones.find(z => z.id === input.delivery?.zoneId);
    if (!zone) throw new OrderError('Bitte den Lieferort wählen.');
    if (!input.delivery?.street || input.delivery.street.length < 4) throw new OrderError('Bitte Straße und Hausnummer angeben.');
  }

  let totals;
  try {
    totals = priceCart(new Map(shop.items.map(i => [i.id, i])), input.cart, f, zone?.fee_cents ?? 0);
  } catch (e) {
    if (e instanceof CartError) throw new OrderError(e.message);
    throw e;
  }
  if (zone && totals.minimumBase < zone.min_order_cents) {
    throw new OrderError(`Mindestbestellwert für ${zone.name}: ${eur(zone.min_order_cents)} ohne Getränke und Pfand. Es fehlen noch ${eur(zone.min_order_cents - totals.minimumBase)}.`);
  }
  const payOk = { cash: r.pay_cash, card_on_site: r.pay_card_on_site, online: r.pay_online && r.stripe_charges_enabled && !!r.stripe_account_id }[input.payment];
  if (!payOk) throw new OrderError('Diese Zahlungsart ist nicht verfügbar.');

  const db = supabaseAdmin();
  const { data: order, error } = await db.rpc('create_order', {
    p: {
      restaurant_id: r.id, source: 'online', fulfillment: f,
      status: input.payment === 'online' ? 'awaiting_payment' : 'received',
      scheduled_for: scheduled, payment_method: input.payment, payment_status: input.payment === 'online' ? 'pending' : 'open',
      subtotal_cents: totals.subtotal, delivery_fee_cents: totals.fee, deposit_cents: totals.deposit, total_cents: totals.total,
      customer: { name: input.customer.name, phone: normalizePhone(input.customer.phone), email: input.customer.email || '' },
      delivery: f === 'delivery' ? { street: input.delivery!.street, zip: input.delivery!.zip ?? '', city: zone!.name, zone_id: zone!.id } : {},
      note: input.note ?? '', idempotency_key: input.idempotencyKey, items: totals.lines,
    } as unknown as Json,
  });
  if (error || !order) throw new Error(error?.message ?? 'Bestellung konnte nicht gespeichert werden');

  if (input.payment === 'online' && order.status === 'awaiting_payment') {
    const base = shopUrl(r.slug);
    const session = order.stripe_checkout_session_id
      ? await stripe().checkout.sessions.retrieve(order.stripe_checkout_session_id, {}, { stripeAccount: r.stripe_account_id! })
      : await stripe().checkout.sessions.create({
          mode: 'payment',
          locale: 'de',
          customer_email: input.customer.email || undefined,
          line_items: [
            ...totals.lines.map(l => ({ quantity: l.quantity, price_data: { currency: 'eur', unit_amount: l.unit_price_cents, product_data: { name: `${l.number} ${l.name}`.slice(0, 120), description: l.modifiers.map(m => (m.kind === 'remove' ? 'ohne ' : '') + m.option).join(', ').slice(0, 300) || undefined } } })),
            ...(totals.deposit ? [{ quantity: 1, price_data: { currency: 'eur', unit_amount: totals.deposit, product_data: { name: 'Pfand' } } }] : []),
            ...(totals.fee ? [{ quantity: 1, price_data: { currency: 'eur', unit_amount: totals.fee, product_data: { name: 'Liefergebühr' } } }] : []),
          ],
          metadata: { order_id: order.id, restaurant_id: r.id },
          payment_intent_data: { metadata: { order_id: order.id, restaurant_id: r.id }, description: `${r.name} · Bestellung ${order.number}` },
          success_url: `${base}/bestellung/${order.tracking_token}?bezahlt=1`,
          cancel_url: `${base}?abgebrochen=1`,
          expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        }, { stripeAccount: r.stripe_account_id!, idempotencyKey: `checkout-${order.id}` });
    if (!order.stripe_checkout_session_id) await db.from('orders').update({ stripe_checkout_session_id: session.id }).eq('id', order.id);
    return { token: order.tracking_token, number: order.number, checkoutUrl: session.url };
  }
  return { token: order.tracking_token, number: order.number, checkoutUrl: null };
}
