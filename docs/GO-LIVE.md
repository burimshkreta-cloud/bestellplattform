# Go-live checklist

## 1. Accounts
- [ ] GitHub repo `bestellplattform` (private) – push this code.
- [ ] Netlify site from the repo. Build command `pnpm build`.
- [ ] Domain bought (e.g. at Netlify or INWX), DNS at Netlify, **wildcard** `*.domain.de` added as domain alias → then `NEXT_PUBLIC_USE_SUBDOMAINS=true`.
- [ ] Supabase project `bestellplattform` (Frankfurt) – already created and migrated. For production use: upgrade to Pro (backups, no pausing after inactivity).

## 2. Environment variables (Netlify)
Copy every key from `.env.example`. Secret key: Supabase → Project Settings → API Keys → secret key.

## 3. Supabase settings
- [ ] Auth → URL configuration: Site URL = `https://domain.de`, redirect URLs `https://domain.de/app/auth/callback`.
- [ ] Auth → SMTP: custom SMTP (Resend/Brevo) so invitations don't hit the 2 mails/hour limit.
- [ ] Auth → Email templates in German (invite, magic link).
- [ ] Make yourself platform admin: `insert into platform_admins (user_id) select id from auth.users where email = 'you@…';`
- [ ] Give the Bodrum owner access: invite him from `/app/admin` → Ansehen → Team, or SQL into `memberships`.

## 4. Stripe (test mode first)
- [ ] Product "Bestellplattform" with prices monthly 89 € and yearly 890 € (net, tax behaviour exclusive) → `STRIPE_PRICE_MONTHLY/YEARLY`.
- [ ] Connect enabled (Settings → Connect), platform profile completed, branding.
- [ ] Webhook 1 "Your account": `https://domain.de/api/stripe/webhook`, events `checkout.session.completed`, `customer.subscription.*`, `invoice.payment_failed` → `STRIPE_WEBHOOK_SECRET`.
- [ ] Webhook 2 "Connected accounts": same URL, events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `account.updated` → `STRIPE_CONNECT_WEBHOOK_SECRET`.
- [ ] Customer portal enabled (cancel, update payment method, invoices).
- [ ] Stripe Tax or manual tax rate 19 % on invoices.
- [ ] Test: subscription with card 4242…, failed payment 4000 0000 0000 0341, online order with Connect test account.

## 5. Legal
- [ ] Operator data in `NEXT_PUBLIC_OPERATOR_*` (Impressum).
- [ ] AGB and AVV in `docs/legal/` reviewed by a lawyer.
- [ ] Bodrum: Impressum (owner, legal form, USt-IdNr.) in Einstellungen; allergens per dish.

## 6. Bodrum launch
- [ ] Owner checks menu (open questions: sauces for no. 85, "ohne" lists, stations).
- [ ] Tablets: Theke (staff login), Küche (kitchen login), optional TV with `/monitor/<token>`.
- [ ] Drivers invited, location permission allowed on their phones.
- [ ] Test order online + at the counter + delivery with live location.
- [ ] Einrichtung → "Shop live schalten". QR code from Einstellungen on flyers and boxes.
