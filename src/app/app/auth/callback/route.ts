import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

/** Handles magic links, invitations and password-reset links. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('weiter') || '/app';
  if (code) {
    const db = await supabaseServer();
    await db.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next.startsWith('/app') ? next : '/app', url.origin));
}
