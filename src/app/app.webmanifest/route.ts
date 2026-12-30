import { APP_NAME } from '@/lib/env';

export const dynamic = 'force-static';

/** Web app manifest for the dashboard (drivers, kitchen, counter). Linked only from /app pages, so shops stay plain websites. */
export function GET() {
  return Response.json({
    name: `${APP_NAME} – Team`,
    short_name: 'Fahrer & Team',
    description: 'Touren, Live-Standort und Bestellungen für das Restaurant-Team.',
    id: '/app',
    start_url: '/app?source=homescreen',
    scope: '/app',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#121513',
    theme_color: '#121513',
    lang: 'de',
    icons: [
      { src: '/icons/fahrer-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/fahrer-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/fahrer-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' } });
}
