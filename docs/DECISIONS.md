# Decisions

- **Dashboard on the main domain under `/app`**, shops on `{slug}.domain` (or `/s/{slug}` until wildcard DNS is set). Fewer moving parts than an `app.` subdomain.
- **No shadcn/ui**: small set of primitives in `globals.css` (`btn`, `input`, `chip`, `card`, `pill`) plus Tailwind. Fewer dependencies, faster tablet UI.
- **Online payment via Stripe Connect with the restaurant's own Stripe account** (full dashboard, direct charges). The restaurant is merchant of record and receives payouts; the platform never holds money. No application fee in v1.
- **Customer tracking by polling** (`/api/orders/[token]` every 5 s) instead of anonymous Realtime: no public table access needed.
- **Dashboard uses Supabase Realtime** on `orders`/`order_items` with RLS plus a 20 s polling fallback.
- **Driver location**: one row per driver (`driver_positions`), shared every ~10 s while the driver switches it on; customers see it only while their order is `out_for_delivery` and the position is younger than 5 minutes. Map tiles: OpenStreetMap.
- **Daily order numbers** per restaurant, assigned in `create_order` with an upsert counter (no race conditions).
- **Auto-reject** in `pg_cron` (every minute); refunds and subscription suspension in the Netlify scheduled function (`/api/cron`, every 5 min) because they need Stripe.
- **Sign-up creates a confirmed account** (no e-mail confirmation step) so owners can start immediately; rate-limited to 3 per IP and hour.
- **Unlaunched shops** (`setup_complete = false`) accept orders for testing but show a preview banner and are `noindex`.

## 2026-12-31 – Dashboard als installierbare Web-App (PWA)
- Manifest `/app.webmanifest` (scope `/app`) nur auf Dashboard-Seiten verlinkt; Shops bleiben normale Websites.
- Kein Service Worker / Offline-Modus: Bestellungen brauchen ohnehin Netz.
- Fahrer-Seite: Installieren-Hinweis (Android-Prompt, iOS-Anleitung) und Wake-Lock, solange der Live-Standort geteilt wird.
- Grenze: Im Browser stoppt GPS bei gesperrtem Bildschirm oder App-Wechsel. Echte Hintergrund-Ortung nur mit nativer App (Backlog).
