import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/database.types';
import { SUPABASE_URL, serverEnv } from '@/lib/env';

let client: ReturnType<typeof createClient<Database>> | null = null;
/** Service-role client. Bypasses RLS: use only in server code after checking permissions yourself. */
export function supabaseAdmin() {
  if (!client) client = createClient<Database>(SUPABASE_URL, serverEnv('SUPABASE_SECRET_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
