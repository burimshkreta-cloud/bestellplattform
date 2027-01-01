'use client';
import { useState } from 'react';
import { ExternalLink, Copy, Plus, Trash2 } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import type { Restaurant } from '@/lib/types';

export default function Settings({ r, isOwner, shopUrl, qrSvg, monitorUrl, privacyTemplate, stripeReady }: { r: Restaurant; isOwner: boolean; shopUrl: string; qrSvg: string; monitorUrl: string; privacyTemplate: string; stripeReady: boolean }) {
  const [v, setV] = useState(r);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const db = supabaseBrowser();
  const say = (ok: boolean, t: string) => { setMsg({ ok, t }); setTimeout(() => setMsg(null), 3500); };
  async function save(patch: Partial<Restaurant>) {
    const { error } = await db.from('restaurants').update(patch).eq('id', r.id);
    if (error) return say(false, 'Speichern fehlgeschlagen: ' + error.message);
    setV(x => ({ ...x, ...patch })); say(true, 'Gespeichert');
  }
  const text = (k: keyof Restaurant, label: string, opts: { type?: string; full?: boolean; placeholder?: string } = {}) => (
    <label className={`flex flex-col gap-1 ${opts.full ? 'sm:col-span-2' : ''}`}><span className="label">{label}</span>
      <input className="input" type={opts.type ?? 'text'} placeholder={opts.placeholder} defaultValue={(v[k] as string) ?? ''} onBlur={e => e.target.value !== ((v[k] as string) ?? '') && save({ [k]: e.target.value || null } as Partial<Restaurant>)} /></label>
  );
  const toggle = (k: keyof Restaurant, label: string, disabled = false) => (
    <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="h-5 w-5" disabled={disabled} checked={!!v[k]} onChange={e => save({ [k]: e.target.checked } as Partial<Restaurant>)} />{label}</label>
  );
  const nums = (k: 'pickup_minutes' | 'delivery_minutes', label: string) => (
    <label className="flex flex-col gap-1"><span className="label">{label}</span><input className="input num" defaultValue={v[k].join(', ')} onBlur={e => { const a = e.target.value.split(/[,\s]+/).map(Number).filter(n => n > 0 && n < 240).slice(0, 4); if (a.length) save({ [k]: a } as Partial<Restaurant>); }} /></label>
  );
  /** Link fields: adds https:// and rejects anything that is not a web address. */
  const link = (k: 'website_url' | 'instagram_url' | 'facebook_url' | 'tiktok_url' | 'google_maps_url', label: string, placeholder: string) => (
    <label className="flex flex-col gap-1"><span className="label">{label}</span>
      <input className="input" inputMode="url" placeholder={placeholder} defaultValue={v[k] ?? ''} onBlur={e => {
        let u = e.target.value.trim();
        if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
        if (u) { try { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || !x.hostname.includes('.')) throw 0; } catch { return say(false, 'Bitte eine gültige Web-Adresse eingeben.'); } }
        e.target.value = u;
        if (u !== (v[k] ?? '')) save({ [k]: u || null } as Partial<Restaurant>);
      }} /></label>
  );
  const [hh, setHh] = useState<{ days: string; time: string }[]>(() => Array.isArray(r.house_hours) ? (r.house_hours as { days: string; time: string }[]) : []);
  const saveHh = (rows: { days: string; time: string }[]) => { setHh(rows); save({ house_hours: rows.filter(x => x.days.trim() || x.time.trim()).map(x => ({ days: x.days.trim().slice(0, 40), time: x.time.trim().slice(0, 40) })) }); };
  async function upload(file: File) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${r.id}/logo-${Date.now()}.${ext}`;
    const { error } = await db.storage.from('public-assets').upload(path, file, { upsert: true, contentType: file.type });
    if (error) return say(false, 'Upload fehlgeschlagen (max. 2 MB, PNG/JPG/WebP/SVG).');
    save({ logo_url: db.storage.from('public-assets').getPublicUrl(path).data.publicUrl });
  }
  async function connectStripe() {
    setBusy(true);
    const res = await fetch('/api/stripe/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rid: r.id }) });
    const d = await res.json(); setBusy(false);
    if (d.url) location.href = d.url; else say(false, d.error ?? 'Stripe ist nicht erreichbar.');
  }
  const copy = (t: string) => navigator.clipboard.writeText(t).then(() => say(true, 'Kopiert'), () => say(false, 'Bitte manuell kopieren'));

  return (
    <main className="gutter mx-auto flex w-full max-w-4xl flex-col gap-4 py-4">
      <h1 className="font-display text-2xl font-extrabold">Einstellungen</h1>
      {msg && <p role="status" className={`fixed bottom-4 left-1/2 z-40 -translate-x-1/2 rounded-xl px-4 py-2 font-semibold shadow-lg ${msg.ok ? 'bg-fg text-bg' : 'bg-bad text-white'}`}>{msg.t}</p>}

      <section className="card grid gap-4 p-4 sm:grid-cols-[1fr_auto]">
        <div>
          <h2 className="font-display text-xl font-extrabold">Ihr Online-Shop</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2"><code className="select-all rounded bg-surface-2 px-2 py-1 text-sm">{shopUrl}</code>
            <button className="btn btn-ghost btn-sm" onClick={() => copy(shopUrl)}><Copy size={14} />Kopieren</button>
            <a className="btn btn-ghost btn-sm" href={shopUrl} target="_blank" rel="noopener"><ExternalLink size={14} />Öffnen</a></p>
          <p className="mt-3 text-sm text-muted">Den QR-Code können Sie auf Flyer, Tischaufsteller und Pizzakartons drucken. Abholmonitor für den Gastraum-TV:</p>
          <code className="mt-1 block select-all break-all rounded bg-surface-2 px-2 py-1 text-xs">{monitorUrl}</code>
        </div>
        <div className="rounded-xl bg-white p-2" aria-label="QR-Code zum Shop" dangerouslySetInnerHTML={{ __html: qrSvg }} />
      </section>

      <section className="card grid gap-3 p-4 sm:grid-cols-2">
        <h2 className="font-display text-xl font-extrabold sm:col-span-2">Restaurant</h2>
        {text('name', 'Name im Shop')}{text('legal_name', 'Firmierung (für Impressum)')}
        {text('street', 'Straße')}{text('zip', 'PLZ')}{text('city', 'Ort')}{text('phone', 'Telefon')}{text('email', 'E-Mail', { type: 'email' })}
        <label className="flex flex-col gap-1"><span className="label">Markenfarbe</span><input type="color" className="h-11 w-full rounded-lg border border-line" defaultValue={v.brand_color} onBlur={e => save({ brand_color: e.target.value })} /></label>
        <div className="flex items-center gap-3 sm:col-span-2">
          {v.logo_url && <img src={v.logo_url} alt="Logo" className="h-14 w-14 rounded-xl object-cover" />}
          <label className="btn btn-ghost btn-sm cursor-pointer">Logo hochladen<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={e => e.target.files?.[0] && upload(e.target.files[0])} /></label>
          {v.logo_url && <button className="btn btn-ghost btn-sm" onClick={() => save({ logo_url: null })}>Entfernen</button>}
        </div>
      </section>

      <section className="card grid gap-3 p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="font-display text-xl font-extrabold">Shop-Fußzeile & Social Media</h2>
          <p className="text-sm text-muted">Erscheint unten im Online-Shop. Logo, Adresse und Telefon kommen aus „Restaurant“, die Online-Zeiten aus „Zeiten“.</p>
        </div>
        {text('tagline', 'Kurzbeschreibung', { full: true, placeholder: 'z. B. Türkische Küche, seit 2019 in Mechernich.' })}
        {link('website_url', 'Website des Restaurants', 'www.ihr-restaurant.de')}
        {link('google_maps_url', 'Google Maps (leer = Adresse)', 'maps.app.goo.gl/…')}
        {link('instagram_url', 'Instagram', 'instagram.com/ihr_restaurant')}
        {link('facebook_url', 'Facebook', 'facebook.com/ihr.restaurant')}
        {link('tiktok_url', 'TikTok', 'tiktok.com/@ihr_restaurant')}
        <div className="sm:col-span-2">
          <span className="label">Öffnungszeiten des Restaurants (vor Ort)</span>
          <p className="text-xs text-muted">Nur zur Anzeige. Die Zeiten für Online-Bestellungen stellen Sie unter „Zeiten“ ein.</p>
          <div className="mt-2 flex flex-col gap-2">
            {hh.map((row, i) => (
              <div key={i} className="flex items-center gap-2">
                <input className="input flex-1" placeholder="Montag – Donnerstag" defaultValue={row.days} onBlur={e => e.target.value !== row.days && saveHh(hh.map((x, j) => j === i ? { ...x, days: e.target.value } : x))} aria-label="Tage" />
                <input className="input num w-40" placeholder="10:00 – 22:00" defaultValue={row.time} onBlur={e => e.target.value !== row.time && saveHh(hh.map((x, j) => j === i ? { ...x, time: e.target.value } : x))} aria-label="Uhrzeit" />
                <button className="btn btn-ghost btn-sm" aria-label="Zeile löschen" onClick={() => saveHh(hh.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
              </div>
            ))}
            <button className="btn btn-ghost btn-sm self-start" onClick={() => setHh([...hh, { days: '', time: '' }])}><Plus size={14} />Zeile hinzufügen</button>
          </div>
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="font-display text-xl font-extrabold">Bestellungen</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-2">{toggle('pickup_enabled', 'Abholung')}{toggle('delivery_enabled', 'Lieferung')}{toggle('dine_in_enabled', 'Hier essen (Theke)')}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          {nums('pickup_minutes', 'Fertig-Zeiten Abholung (min)')}{nums('delivery_minutes', 'Fertig-Zeiten Lieferung (min)')}
          <label className="flex flex-col gap-1"><span className="label">Automatisch ablehnen nach (min)</span><input className="input num" type="number" min={2} max={60} defaultValue={v.auto_reject_minutes} onBlur={e => save({ auto_reject_minutes: Math.min(60, Math.max(2, Number(e.target.value) || 8)) })} /></label>
          <label className="flex flex-col gap-1"><span className="label">Letzte Bestellung vor Schluss (min)</span><input className="input num" type="number" min={0} max={90} defaultValue={v.last_order_buffer_minutes} onBlur={e => save({ last_order_buffer_minutes: Math.max(0, Number(e.target.value) || 0) })} /></label>
          <label className="flex flex-col gap-1"><span className="label">Vorbestellung in Küche zeigen (min vorher)</span><input className="input num" type="number" min={5} max={180} defaultValue={v.kitchen_lead_minutes} onBlur={e => save({ kitchen_lead_minutes: Math.max(5, Number(e.target.value) || 30) })} /></label>
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="font-display text-xl font-extrabold">Zahlung im Shop</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-2">{toggle('pay_cash', 'Bar bei Abholung/Lieferung')}{toggle('pay_card_on_site', 'Karte vor Ort')}{toggle('pay_online', 'Online bezahlen (Karte, Apple Pay, Google Pay)', !v.stripe_charges_enabled)}</div>
        {v.stripe_charges_enabled
          ? <p className="text-sm font-semibold text-ok">✓ Stripe-Konto verbunden. Online-Zahlungen gehen direkt auf Ihr Stripe-Konto, Auszahlung auf Ihr Bankkonto.</p>
          : isOwner && (stripeReady
            ? <div className="flex flex-wrap items-center gap-3"><button className="btn btn-brand" disabled={busy} onClick={connectStripe}>{v.stripe_account_id ? 'Stripe-Einrichtung fortsetzen' : 'Online-Zahlung einrichten (Stripe)'}</button><span className="text-sm text-muted">Dauert ca. 10 Minuten. Sie brauchen Ausweis, IBAN und Steuernummer.</span></div>
            : <p className="text-sm text-muted">Online-Zahlung ist auf dieser Plattform noch nicht freigeschaltet.</p>)}
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="font-display text-xl font-extrabold">Rechtstexte im Shop</h2>
        <p className="text-sm text-muted">Pflicht für jeden Online-Shop. Bitte vollständig ausfüllen (Inhaber, Rechtsform, USt-IdNr., Registereintrag, Aufsichtsbehörde falls vorhanden). Wir geben keine Rechtsberatung.</p>
        <label className="flex flex-col gap-1"><span className="label">Impressum</span><textarea className="input min-h-40" defaultValue={v.impressum ?? ''} onBlur={e => save({ impressum: e.target.value || null })} /></label>
        <label className="flex flex-col gap-1"><span className="label">Datenschutzerklärung (leer lassen = unsere Vorlage)</span><textarea className="input min-h-40" defaultValue={v.privacy ?? ''} placeholder={privacyTemplate.slice(0, 300) + ' …'} onBlur={e => save({ privacy: e.target.value || null })} /></label>
      </section>
    </main>
  );
}
