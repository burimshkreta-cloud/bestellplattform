'use server';
import { z } from 'zod';
import { requireMember } from '@/lib/auth';
import { loadShop } from '@/lib/shop';
import { priceCart, CartError } from '@/lib/pricing';
import { normalizePhone } from '@/lib/phone';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { Json } from '@/lib/database.types';

const Input = z.object({
  rid: z.string().uuid(),
  source: z.enum(['counter', 'phone']),
  fulfillment: z.enum(['pickup', 'delivery', 'dine_in']),
  cart: z.array(z.object({ itemId: z.string().uuid(), qty: z.number().int().min(1).max(50), optionIds: z.array(z.string().uuid()), note: z.string().max(140).optional() })).min(1),
  customer: z.object({ name: z.string().max(80), phone: z.string().max(30) }),
  delivery: z.object({ street: z.string().max(120), zoneId: z.string().uuid().nullable() }).optional(),
  minutes: z.number().int().min(0).max(240),
  payment: z.enum(['cash', 'card_on_site']),
  paid: z.boolean(),
  note: z.string().max(400).optional(),
  idempotencyKey: z.string().min(8).max(80),
});

export async function createCounterOrder(raw: z.infer<typeof Input>) {
  const input = Input.parse(raw);
  const { user, restaurant } = await requireMember(input.rid, ['owner', 'manager', 'staff']);
  const shop = await loadShop(restaurant.slug);
  if (!shop) return { error: 'Restaurant nicht gefunden.' };
  let zone;
  if (input.fulfillment === 'delivery') {
    zone = shop.zones.find(z => z.id === input.delivery?.zoneId);
    if (!zone) return { error: 'Bitte den Lieferort wählen.' };
    if (!input.delivery?.street.trim()) return { error: 'Bitte die Lieferadresse eintragen.' };
  }
  let t;
  try { t = priceCart(new Map(shop.items.map(i => [i.id, i])), input.cart, input.fulfillment, zone?.fee_cents ?? 0); }
  catch (e) { return { error: e instanceof CartError ? e.message : 'Bestellung ungültig.' }; }
  const phone = input.customer.phone.trim() ? normalizePhone(input.customer.phone) : '';
  const { data, error } = await supabaseAdmin().rpc('create_order', {
    p: {
      restaurant_id: input.rid, source: input.source, fulfillment: input.fulfillment, status: 'accepted',
      promised_at: new Date(Date.now() + input.minutes * 60000).toISOString(),
      payment_method: input.payment, payment_status: input.paid ? 'paid' : 'open',
      subtotal_cents: t.subtotal, delivery_fee_cents: t.fee, deposit_cents: t.deposit, total_cents: t.total,
      customer: { name: input.customer.name.trim(), phone, email: '' },
      delivery: zone ? { street: input.delivery!.street.trim(), zip: '', city: zone.name, zone_id: zone.id } : {},
      note: input.note ?? '', idempotency_key: input.idempotencyKey, created_by: user.id, items: t.lines,
    } as unknown as Json,
  });
  if (error || !data) return { error: 'Bestellung konnte nicht gespeichert werden.' };
  return { number: data.number, belowMinimum: zone && t.minimumBase < zone.min_order_cents ? zone.min_order_cents - t.minimumBase : 0 };
}

export async function lookupCustomer(rid: string, phone: string) {
  const { db } = await requireMember(rid, ['owner', 'manager', 'staff']);
  const p = normalizePhone(phone);
  if (p.length < 8) return null;
  const { data } = await db.from('customers').select('name, last_street, last_zone_id, order_count, notes').eq('restaurant_id', rid).eq('phone', p).maybeSingle();
  return data;
}
