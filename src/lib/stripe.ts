import 'server-only';
import Stripe from 'stripe';
import { serverEnv, hasEnv } from '@/lib/env';

let s: Stripe | null = null;
export function stripe() {
  if (!s) s = new Stripe(serverEnv('STRIPE_SECRET_KEY'));
  return s;
}
export const stripeConfigured = () => hasEnv('STRIPE_SECRET_KEY');
