import { notFound } from 'next/navigation';
import { loadShop, shopAvailability } from '@/lib/shop';
import Shop from '@/components/shop/Shop';

export const dynamic = 'force-dynamic';

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await loadShop(slug);
  if (!shop) notFound();
  const r = shop.restaurant;
  const avail = shopAvailability(r);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Restaurant', name: r.name, telephone: r.phone,
    address: { '@type': 'PostalAddress', streetAddress: r.street, postalCode: r.zip, addressLocality: r.city, addressCountry: 'DE' },
    hasMenu: 'Online-Speisekarte',
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Shop
        restaurant={{
          slug: r.slug, name: r.name, street: r.street, zip: r.zip, city: r.city, phone: r.phone, timezone: r.timezone, logo_url: r.logo_url,
          pickup_enabled: r.pickup_enabled, delivery_enabled: r.delivery_enabled, pay_cash: r.pay_cash, pay_card_on_site: r.pay_card_on_site,
          pay_online: r.pay_online && r.stripe_charges_enabled && !!r.stripe_account_id, buffer: r.last_order_buffer_minutes,
          pickup_lead: r.pickup_minutes[0] ?? 20, delivery_lead: r.delivery_minutes[0] ?? 45, pickup_minutes: r.pickup_minutes, delivery_minutes: r.delivery_minutes,
        }}
        footer={{
          slug: r.slug, name: r.name, legal_name: r.legal_name, tagline: r.tagline, logo_url: r.logo_url, street: r.street, zip: r.zip, city: r.city, phone: r.phone, email: r.email,
          website_url: r.website_url, instagram_url: r.instagram_url, facebook_url: r.facebook_url, tiktok_url: r.tiktok_url, google_maps_url: r.google_maps_url,
          house_hours: Array.isArray(r.house_hours) ? (r.house_hours as { days: string; time: string }[]) : [],
          pay_cash: r.pay_cash, pay_card_on_site: r.pay_card_on_site, pay_online: r.pay_online && r.stripe_charges_enabled && !!r.stripe_account_id,
          pickup_enabled: r.pickup_enabled, delivery_enabled: r.delivery_enabled,
        }}
        unavailable={avail.ok ? null : avail.reason}
        preview={!r.setup_complete}
        categories={shop.categories.map(c => ({ id: c.id, name: c.name, description: c.description }))}
        items={shop.items}
        zones={shop.zones.map(z => ({ id: z.id, name: z.name, min: z.min_order_cents, fee: z.fee_cents, zips: z.zip_codes }))}
        hours={shop.hours}
        closures={shop.closures}
      />
    </>
  );
}
