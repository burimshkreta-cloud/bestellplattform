import Link from 'next/link';
import { ChefHat, Smartphone, Bike, ClipboardList, BarChart3, ShieldCheck } from 'lucide-react';
import { APP_NAME } from '@/lib/env';
import { OPERATOR } from '@/lib/operator';
import Savings from '@/components/Savings';

const FEATURES = [
  { icon: Smartphone, t: 'Eigener Online-Shop', d: 'Ihre Speisekarte mit Nummern, Extras und „ohne …“. Abholen oder liefern, bar, Karte oder online bezahlt. Keine Provision.' },
  { icon: ChefHat, t: 'Küche ohne Zettel', d: 'Jede Bestellung erscheint sofort auf dem Tablet, nach Station sortiert: Grill, Pizza, Küche. Abhaken, fertig melden.' },
  { icon: ClipboardList, t: 'Theke und Telefon', d: 'Nummer eintippen, Enter. Stammkunden werden an der Telefonnummer erkannt, die Adresse ist schon da.' },
  { icon: Bike, t: 'Lieferung mit Live-Standort', d: 'Liefergebiete mit Mindestbestellwert, Fahrer-App, Route per Tipp. Der Kunde sieht, wo sein Essen ist.' },
  { icon: BarChart3, t: 'Zahlen auf einen Blick', d: 'Umsatz pro Stunde, Top-Gerichte, Liefergebiete, Annahmezeiten. Export für die Buchhaltung.' },
  { icon: ShieldCheck, t: 'Für Deutschland gebaut', d: 'Server in Frankfurt, DSGVO, Allergenkennzeichnung, „zahlungspflichtig bestellen“, kein Tracking.' },
];

export default function Landing() {
  return (
    <div>
      <header className="gutter mx-auto flex max-w-6xl items-center gap-4 py-5">
        <span className="font-display text-xl font-extrabold">{APP_NAME}</span>
        <nav className="ml-auto flex gap-2"><Link href="/app/login" className="btn btn-ghost btn-sm">Anmelden</Link><Link href="/app/registrieren" className="btn btn-brand btn-sm">Kostenlos testen</Link></nav>
      </header>
      <main>
        <section className="gutter mx-auto grid max-w-6xl items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow">Für Imbiss, Pizzeria, Grill und Bäckerei</p>
            <h1 className="mt-3 font-display text-5xl font-extrabold leading-[1.02] sm:text-6xl">Bestellungen ohne Zettel.<br />Online ohne Provision.</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">Online-Shop, Küchenbildschirm, Theke und Lieferung in einem System. Für einen festen Monatspreis statt 13 bis 30 % Provision pro Bestellung.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/app/registrieren" className="btn btn-brand text-base">14 Tage kostenlos testen</Link><Link href="/s/bodrum" className="btn btn-ghost text-base">Beispiel-Shop ansehen</Link></div>
            <p className="mt-3 text-sm text-muted">Keine Kreditkarte nötig. Einrichtung vor Ort möglich.</p>
          </div>
          <div aria-hidden className="relative">
            <div className="card rotate-[-2deg] p-4 shadow-xl">
              <div className="flex items-baseline justify-between"><span className="num text-3xl font-bold">#14</span><span className="pill bg-ok-soft text-ok">Abholung</span></div>
              <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
                <div><b className="num">2×</b> <b>Drehspieß-Tasche</b><div className="text-sm">Hähnchen · <span className="font-bold text-bad">ohne Zwiebeln</span></div></div>
                <div><b className="num">1×</b> <b>Pizza Bodrum</b><div className="text-sm">+ Jalapeños · Halb / halb</div></div>
                <div><b className="num">2×</b> <b>Ayran</b></div>
              </div>
              <div className="mt-3 rounded-xl bg-ok py-3 text-center font-bold text-white">Fertig · #14 aufrufen</div>
            </div>
            <div className="card absolute -bottom-6 -left-4 w-48 rotate-[3deg] p-3 shadow-lg"><p className="eyebrow">Eingang</p><p className="font-bold">Neue Online-Bestellung</p><p className="num text-sm text-muted">Annehmen: 15 · 20 · 30 min</p></div>
          </div>
        </section>
        <section className="gutter mx-auto max-w-6xl py-12">
          <h2 className="font-display text-3xl font-extrabold">Alles, was zwischen Bestellung und Übergabe passiert</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map(f => { const I = f.icon; return <div key={f.t} className="card p-5"><I /><h3 className="mt-3 text-lg font-bold">{f.t}</h3><p className="mt-1 text-muted">{f.d}</p></div>; })}</div>
        </section>
        <section className="gutter mx-auto max-w-6xl py-12">
          <h2 className="font-display text-3xl font-extrabold">Was Sie im Monat sparen</h2>
          <p className="mt-2 text-muted">Schieben Sie die Regler auf Ihre Zahlen.</p>
          <div className="mt-6"><Savings monthlyFeeCents={Number(process.env.NEXT_PUBLIC_PRICE_MONTHLY_CENTS || 8900)} /></div>
        </section>
        <section className="gutter mx-auto max-w-6xl py-12">
          <div className="card grid gap-6 p-6 md:grid-cols-2">
            <div><h2 className="font-display text-3xl font-extrabold">Ein Preis. Alles drin.</h2><p className="mt-2 text-muted">Monatlich kündbar. Einrichtung, Speisekarten-Import und Schulung vor Ort auf Wunsch als Paket.</p></div>
            <div className="flex flex-col gap-2">
              <p className="num text-4xl font-bold">{process.env.NEXT_PUBLIC_PRICE_MONTHLY_LABEL || '89 € / Monat'}</p><p className="text-sm text-muted">zzgl. MwSt. · Online-Zahlungen: nur die Stripe-Gebühr, direkt an Ihr Konto</p>
              <Link href="/app/registrieren" className="btn btn-brand mt-2 self-start">Jetzt testen</Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="gutter mx-auto flex max-w-6xl flex-wrap gap-4 border-t border-line py-6 text-sm text-muted">
        <span>© {new Date().getFullYear()} {OPERATOR.name}</span><Link href="/impressum">Impressum</Link><Link href="/datenschutz">Datenschutz</Link><Link href="/agb">AGB</Link><Link href="/avv">Auftragsverarbeitung</Link>
      </footer>
    </div>
  );
}
