import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const ROOT = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3000').toLowerCase();
const RESERVED = new Set(['www', 'app', 'admin', 'api', 'mail']);

/**
 * Host routing:
 *  - {slug}.ROOT        → /s/{slug}/…   (restaurant shop)
 *  - custom domain      → /s/{domain}/… (resolved by custom_domain)
 *  - ROOT, www, app     → marketing + /app dashboard
 * Also refreshes the Supabase session cookie for /app routes.
 */
export async function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').toLowerCase();
  const url = req.nextUrl;
  const path = url.pathname;
  if (path.startsWith('/_next') || path.startsWith('/api') || path.includes('.')) return NextResponse.next();

  const isRoot = host === ROOT || host === `www.${ROOT}` || host === `app.${ROOT}` || host.endsWith('.netlify.app') || host.startsWith('localhost') || host.startsWith('127.0.0.1');
  if (!isRoot) {
    let key: string | null = null;
    if (host.endsWith(`.${ROOT}`)) {
      const sub = host.slice(0, -(ROOT.length + 1));
      if (!RESERVED.has(sub) && !sub.includes('.')) key = sub;
    } else {
      key = host.replace(/^www\./, '').split(':')[0];
    }
    if (key && !path.startsWith('/s/')) {
      const r = url.clone();
      r.pathname = `/s/${key}${path === '/' ? '' : path}`;
      return NextResponse.rewrite(r);
    }
  }

  if (path.startsWith('/app')) {
    let res = NextResponse.next({ request: req });
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    const open = ['/app/login', '/app/registrieren', '/app/passwort', '/app/auth'];
    if (!data.user && !open.some(p => path.startsWith(p))) {
      const r = url.clone(); r.pathname = '/app/login'; r.searchParams.set('weiter', path);
      return NextResponse.redirect(r);
    }
    return res;
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
