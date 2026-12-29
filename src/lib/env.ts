// Central access to environment variables. Server-only values throw when missing at use time.
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Bestellplattform';
export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3000';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export function serverEnv(name: 'SUPABASE_SECRET_KEY' | 'STRIPE_SECRET_KEY' | 'STRIPE_WEBHOOK_SECRET' | 'STRIPE_CONNECT_WEBHOOK_SECRET' | 'STRIPE_PRICE_MONTHLY' | 'STRIPE_PRICE_YEARLY' | 'STRIPE_PRICE_SETUP' | 'CRON_SECRET' | 'RESEND_API_KEY' | 'MAIL_FROM') {
  const v = process.env[name];
  if (!v) throw new Error(`Umgebungsvariable ${name} fehlt`);
  return v;
}
export const hasEnv = (name: string) => !!process.env[name];

/** URL of a restaurant's shop. Uses the subdomain when wildcard DNS is configured, else the /s/ path. */
export function shopUrl(slug: string) {
  if (process.env.NEXT_PUBLIC_USE_SUBDOMAINS === 'true') {
    const proto = SITE_URL.startsWith('https') ? 'https' : 'http';
    return `${proto}://${slug}.${ROOT_DOMAIN}`;
  }
  return `${SITE_URL}/s/${slug}`;
}
