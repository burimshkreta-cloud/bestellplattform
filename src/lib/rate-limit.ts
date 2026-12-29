import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Returns false when `key` was hit `max` times within `windowSec`. Records the hit otherwise. */
export async function rateLimit(key: string, max: number, windowSec: number) {
  const db = supabaseAdmin();
  const since = new Date(Date.now() - windowSec * 1000).toISOString();
  const { count } = await db.from('rate_hits').select('key', { count: 'exact', head: true }).eq('key', key).gte('at', since);
  if ((count ?? 0) >= max) return false;
  await db.from('rate_hits').insert({ key });
  return true;
}
