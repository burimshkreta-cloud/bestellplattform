'use client';
import { useEffect, useRef, useState } from 'react';
import { Phone, MapPin, Mail, Camera, ThumbsUp, Music2, Globe } from 'lucide-react';
import type { HourRow } from '@/lib/hours';

export type FooterInfo = {
  slug: string; name: string; legal_name: string | null; tagline: string | null; logo_url: string | null;
  street: string | null; zip: string | null; city: string | null; phone: string | null; email: string | null;
  website_url: string | null; instagram_url: string | null; facebook_url: string | null; tiktok_url: string | null; google_maps_url: string | null;
  house_hours: { days: string; time: string }[];
  pay_cash: boolean; pay_card_on_site: boolean; pay_online: boolean; pickup_enabled: boolean; delivery_enabled: boolean;
};

/** Official marks, dropped into /public/brands by the operator (see README there). Missing file → text only. */
const BRAND_FILES: Record<string, string> = {
  Visa: '/brands/visa.svg', Mastercard: '/brands/mastercard.svg', 'Apple Pay': '/brands/apple-pay.svg', 'Google Pay': '/brands/google-pay.svg',
  Instagram: '/brands/instagram.svg', Facebook: '/brands/facebook.svg', TikTok: '/brands/tiktok.svg',
};

/** Shows the brand file if it exists, otherwise the fallback. */
function BrandMark({ name, className, fallback }: { name: string; className: string; fallback: React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // The server-rendered <img> may fail before React attaches onError, so check once after mount too.
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setFailed(true); }, []);
  const src = BRAND_FILES[name];
  if (!src || failed) return <>{fallback}</>;
  return <img ref={ref} src={src} alt={name} className={className} onError={() => setFailed(true)} />;
}

const DAY = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const t = (s: string) => s.slice(0, 5);

/** Groups weekdays with the same times: "Montag – Donnerstag 12:30 – 21:30", rest days as "Ruhetag". */
export function groupHours(hours: HourRow[], kind: string) {
  const text = (wd: number) => hours.filter(h => h.kind === kind && h.weekday === wd).sort((a, b) => a.opens.localeCompare(b.opens)).map(h => `${t(h.opens)} – ${t(h.closes)}`).join(', ') || 'Ruhetag';
  const out: { days: string; time: string }[] = [];
  let start = 0;
  for (let i = 1; i <= ORDER.length; i++) {
    if (i < ORDER.length && text(ORDER[i]) === text(ORDER[start])) continue;
    const a = DAY[ORDER[start]], b = DAY[ORDER[i - 1]];
    out.push({ days: a === b ? a : `${a} – ${b}`, time: text(ORDER[start]) });
    start = i;
  }
  return out;
}

function HoursTable({ title, rows }: { title: string; rows: { days: string; time: string }[] }) {
  return (
    <div>
      <h4 className="mb-1 font-bold">{title}</h4>
      <dl className="text-sm">
        {rows.map((r, i) => <div key={i} className="flex justify-between gap-4 border-b border-line py-1.5"><dt>{r.days}</dt><dd className="num text-right">{r.time}</dd></div>)}
      </dl>
    </div>
  );
}

export default function ShopFooter({ r, hours }: { r: FooterInfo; hours: HourRow[] }) {
  const pickup = groupHours(hours, 'pickup');
  const delivery = groupHours(hours, 'delivery');
  const same = JSON.stringify(pickup) === JSON.stringify(delivery);
  const address = [r.street, [r.zip, r.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const maps = r.google_maps_url || (address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name}, ${address}`)}` : null);
  const social = [
    r.instagram_url && { href: r.instagram_url, label: 'Instagram', icon: <Camera size={16} /> },
    r.facebook_url && { href: r.facebook_url, label: 'Facebook', icon: <ThumbsUp size={16} /> },
    r.tiktok_url && { href: r.tiktok_url, label: 'TikTok', icon: <Music2 size={16} /> },
    maps && { href: maps, label: 'Google Maps', icon: <MapPin size={16} /> },
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[];
  const pay = [r.pay_cash && 'Barzahlung', r.pay_card_on_site && 'Karte vor Ort', ...(r.pay_online ? ['Visa', 'Mastercard', 'Apple Pay', 'Google Pay'] : [])].filter(Boolean) as string[];

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="gutter mx-auto grid max-w-6xl gap-10 py-10 md:grid-cols-[1.2fr_1.4fr_1fr]">
        <div className="flex flex-col gap-3">
          {r.logo_url ? <img src={r.logo_url} alt="" className="h-20 w-20 rounded-2xl object-cover" /> : <div aria-hidden className="grid h-20 w-20 place-items-center rounded-2xl bg-brand font-display text-3xl font-extrabold text-brand-ink">{r.name.slice(0, 1)}</div>}
          <h3 className="font-display text-2xl font-extrabold">{r.name}</h3>
          {r.tagline && <p className="text-muted">{r.tagline}</p>}
          {address && <p className="text-sm">{r.street}<br />{r.zip} {r.city}</p>}
          <p className="flex flex-col gap-1 text-sm">
            {r.phone && <a className="num inline-flex items-center gap-2" href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}><Phone size={14} />{r.phone}</a>}
            {r.email && <a className="inline-flex items-center gap-2 break-all" href={`mailto:${r.email}`}><Mail size={14} />{r.email}</a>}
          </p>
        </div>

        <div className="flex flex-col gap-5">
          <h3 className="font-display text-xl font-extrabold">Öffnungszeiten</h3>
          {r.house_hours.length > 0 && <HoursTable title="Restaurant" rows={r.house_hours} />}
          {same || !r.delivery_enabled || !r.pickup_enabled
            ? <HoursTable title="Online bestellen" rows={r.delivery_enabled && !r.pickup_enabled ? delivery : pickup} />
            : <><HoursTable title="Online bestellen · Abholung" rows={pickup} /><HoursTable title="Online bestellen · Lieferung" rows={delivery} /></>}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-display text-xl font-extrabold">Service</h3>
          <a className="py-1" href="#top">Speisekarte</a>
          <a className="py-1" href={`/s/${r.slug}/impressum`}>Impressum</a>
          <a className="py-1" href={`/s/${r.slug}/datenschutz`}>Datenschutz</a>
          {r.website_url && <a className="inline-flex items-center gap-2 py-1" href={r.website_url} target="_blank" rel="noopener"><Globe size={14} />Website des Restaurants</a>}
        </div>
      </div>

      <div className="gutter mx-auto flex max-w-6xl flex-col items-center gap-6 border-t border-line py-8 text-center">
        <div className="flex flex-wrap justify-center gap-3">
          {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="btn btn-brand"><Phone size={16} /><span className="num">{r.phone}</span></a>}
          {social.map(s => <a key={s.label} href={s.href} target="_blank" rel="noopener" className="btn btn-ghost uppercase tracking-wide"><BrandMark name={s.label} className="h-5 w-5 object-contain" fallback={s.icon} />{s.label}</a>)}
        </div>
        {pay.length > 0 && (
          <div>
            <h3 className="font-display text-lg font-extrabold">Zahlungsarten</h3>
            <ul className="mt-3 flex flex-wrap justify-center gap-2">{pay.map(p => (
              <li key={p} className="flex h-10 items-center rounded-lg border border-line bg-white px-3 text-sm font-bold text-[#111]">
                <BrandMark name={p} className="h-6 w-auto max-w-20 object-contain" fallback={p} />
              </li>
            ))}</ul>
          </div>
        )}
        <p className="flex flex-wrap justify-center gap-5 text-sm"><a className="underline" href={`/s/${r.slug}/impressum`}>Impressum</a><a className="underline" href={`/s/${r.slug}/datenschutz`}>Datenschutz</a></p>
        <p className="text-xs text-muted">© {new Date().getFullYear()} {r.legal_name || r.name} · Alle Preise inkl. MwSt., Pfand wird gesondert berechnet. Allergene und Zusatzstoffe stehen beim Gericht.</p>
      </div>
    </footer>
  );
}
