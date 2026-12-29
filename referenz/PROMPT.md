# Auftrag: Multi-Tenant-Bestellplattform für Imbisse, Pizzerien und Grill-Restaurants

Du bist mein Senior-Full-Stack-Entwickler. Du baust mit mir ein produktionsreifes SaaS, das ich als Agentur (Frankenberger Media) an Restaurants in Deutschland verkaufe. Das erste Restaurant ist das **Bodrum Grill-House** in Mechernich-Kommern. Danach kommen weitere Restaurants auf dieselbe Plattform.

Arbeitsname des Produkts: **{{PRODUKTNAME}}** (ersetze ihn überall, sobald ich einen Namen festlege; bis dahin als Konstante `APP_NAME` an einer Stelle).

Die Benutzeroberfläche ist komplett **Deutsch**. Code, Variablennamen, Commits und Kommentare schreibst du auf **Englisch**.

---

## 1. Das Problem, das wir lösen

Kleine Imbisse nehmen Bestellungen heute auf Papier auf: an der Theke, am Telefon, für Lieferungen. Die Küche arbeitet mit Zetteln. Online verkaufen sie über Lieferando und zahlen dort 13 % (Eigenlieferung) bis 30 % Provision.

Unser Produkt ersetzt die Zettel und Lieferando durch:

1. **Online-Shop** pro Restaurant (eigene Subdomain), provisionsfrei, mobil zuerst.
2. **Bestell-Eingang**: Online-Bestellungen kommen mit Ton an, das Personal nimmt sie mit einer Fertigzeit an oder lehnt sie ab.
3. **Thekenbestellung**: Personal erfasst Bestellungen an der Theke oder am Telefon auf dem Tablet (Artikelnummer eintippen oder antippen).
4. **Küchenbildschirm (KDS)**: alle Bestellungen live, filterbar nach Station (Grill, Pizza, Küche), Artikel abhaken, Bestellung fertigmelden.
5. **Abholmonitor** für den Gastraum und **Fahreransicht** für Lieferungen.
6. **Speisekarte, Liefergebiete, Öffnungszeiten** selbst pflegen.
7. **Statistik** für den Inhaber.
8. **Abrechnung**: Das Restaurant zahlt mir ein Monatsabo über Stripe.

**Wichtig, rechtlich:** Das Produkt ist **kein Kassensystem** im Sinne der KassenSichV. Es gibt keine TSE, keine Bons mit Steuerausweis als Beleg, keine Z-Berichte. Bezahlt wird beim Restaurant (bar oder Karte an deren eigener Kasse/Terminal). In der Oberfläche heißt es nie „Kasse“, sondern „Theke“, „Bestellung aufnehmen“ o. Ä. Wir speichern nur, *wie* der Kunde zahlen will und ob die Bestellung als bezahlt markiert wurde.

---

## 2. Wie du arbeitest

- Arbeite **in Phasen** (Abschnitt 13). Beginne jede Phase mit einem kurzen Plan (Dateien, Migrationen, offene Fragen). Frag mich nur, wenn eine Entscheidung wirklich nicht aus diesem Dokument folgt; sonst triff die vernünftige Standardentscheidung und notiere sie in `docs/DECISIONS.md`.
- Am Ende jeder Phase: Typecheck, Lint, Tests grün, `README.md` aktualisiert, ein Commit pro abgeschlossenem Schritt mit klarer Nachricht. Zeig mir dann, was ich manuell testen soll.
- Lies zuerst die Dateien im Ordner `referenz/` (siehe Abschnitt 12). Sie sind ein funktionierender HTML-Prototyp. Übernimm daraus Abläufe und Geschäftsregeln, **nicht** den Code.
- Lege eine `CLAUDE.md` im Projekt an mit: Stack, Ordnerstruktur, Befehle, Konventionen, Status der Phasen. Halte sie aktuell.
- Keine halben Sachen: Kein TODO-Code ohne Eintrag in `docs/BACKLOG.md`, keine Fake-Daten im Produktivpfad, keine Secrets im Client.

---

## 3. Tech-Stack (fest)

| Bereich | Wahl |
|---|---|
| Framework | Next.js (aktuelle stabile Version, App Router, Server Components, Server Actions), TypeScript `strict` |
| Paketmanager | pnpm |
| UI | Tailwind CSS, shadcn/ui, lucide-react Icons |
| Formulare/Validierung | react-hook-form + Zod (dieselben Zod-Schemas auf Client und Server) |
| Datenbank/Auth/Realtime/Storage | Supabase (Postgres, Row Level Security, Realtime, Storage für Logos/Bilder), Region **EU (Frankfurt)** |
| DB-Zugriff | `@supabase/ssr`; generierte TypeScript-Typen (`supabase gen types`) |
| Migrationen | Supabase CLI, SQL-Migrationen in `supabase/migrations`, lokal mit `supabase start` |
| Hosting | Netlify (Next.js Runtime), Wildcard-Subdomain `*.{{DOMAIN}}` |
| Abo-Zahlungen | Stripe Billing (Checkout, Customer Portal, Webhooks) |
| E-Mail | Resend (Bestellbestätigung an Kunden, Einladungen ans Team) |
| Tests | Vitest (Logik, Preisberechnung, Regeln), Playwright (End-to-End), pgTAP oder SQL-Tests für RLS |
| Fehler-Logging | Sentry (optional per Env-Variable, standardmäßig aus) |
| Datum/Zeit | `date-fns` + `date-fns-tz`, Zeitzone pro Restaurant (Standard `Europe/Berlin`) |

Geld wird **immer als Integer in Cent** gespeichert und berechnet. Anzeige mit `Intl.NumberFormat('de-DE', {style:'currency', currency:'EUR'})`.

---

## 4. Mandanten (Multi-Tenancy)

- Jedes Restaurant ist ein **Tenant** mit eindeutigem `slug`.
- Öffentlicher Shop: `https://{slug}.{{DOMAIN}}` (später optional eigene Domain pro Restaurant, Feld `custom_domain` schon jetzt anlegen).
- Dashboard für das Personal: `https://app.{{DOMAIN}}` mit Restaurant-Auswahl, falls ein Nutzer zu mehreren gehört.
- Marketing-Seite + Registrierung: `https://{{DOMAIN}}`.
- Plattform-Admin (nur ich): `https://app.{{DOMAIN}}/admin`.
- Next.js Middleware erkennt Subdomain bzw. Custom Domain und setzt den Tenant. Lokal: `bodrum.localhost:3000`.
- **Jede** tenant-bezogene Tabelle hat `restaurant_id` und RLS-Policies. Keine Abfrage darf sich auf Client-Filter verlassen.

---

## 5. Rollen und Rechte

| Rolle | Darf |
|---|---|
| `platform_admin` | Alles, alle Restaurants, Abos einsehen, Restaurants sperren |
| `owner` | Alles im eigenen Restaurant inkl. Abo, Team, Einstellungen, Statistik |
| `manager` | Speisekarte, Zeiten, Liefergebiete, Bestellungen, Statistik; kein Abo, keine Team-Verwaltung |
| `staff` | Eingang, Theke, Küche, Abholmonitor, Fahrerzuweisung, „ausverkauft“ schalten |
| `kitchen` | Nur Küchenbildschirm und Abholmonitor |
| `driver` | Nur eigene zugewiesene Lieferungen (mobile Ansicht) |

- Endkunden haben **kein Konto**. Sie verfolgen ihre Bestellung über einen geheimen `tracking_token` in der URL (`/bestellung/{token}`).
- Tablets in der Küche: Ein Gerät kann mit einem langlebigen **Geräte-Login** (Rolle `kitchen`, eigener Nutzer pro Gerät) angemeldet bleiben. Login per E-Mail + Passwort oder Magic Link; Team-Einladung per E-Mail.

---

## 6. Datenmodell (Startpunkt, verfeinere bei Bedarf und dokumentiere Änderungen)

Alle Tabellen: `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` (Trigger). Tenant-Tabellen: `restaurant_id uuid not null references restaurants on delete cascade`, Index darauf.

**restaurants**: `slug` (unique), `name`, `legal_name`, `street`, `zip`, `city`, `phone`, `email`, `timezone`, `logo_path`, `brand_color`, `custom_domain`, `impressum_md`, `privacy_md`, `order_number_prefix`, `accepting_orders bool` (Pause-Schalter), `pause_reason`, `auto_reject_minutes int default 8`, `default_pickup_minutes int default 20`, `default_delivery_minutes int default 45`, `pickup_enabled`, `delivery_enabled`, `dine_in_enabled`, `payment_methods text[]` (`cash`, `card_on_site`), `status` (`trial`, `active`, `past_due`, `suspended`).

**memberships**: `user_id → auth.users`, `restaurant_id`, `role`, unique(user_id, restaurant_id).

**opening_hours**: `weekday 0–6`, `kind` (`pickup` | `delivery`), `opens_at time`, `closes_at time` (mehrere Zeilen pro Tag erlaubt, z. B. Mittagspause).
**closures**: `date`, `reason` (Ruhetag-Ausnahmen, Urlaub, Feiertage). Feiertage: Wochenregel gilt, außer eine `closure` oder ein `override_open` sagt etwas anderes.

**delivery_zones**: `name` (Ortsname), `zip_codes text[]`, `min_order_cents`, `fee_cents`, `extra_minutes`, `active`, `sort`.

**menu_categories**: `name`, `description`, `sort`, `station` (`grill` | `pizza` | `kitchen` | `counter`), `counts_toward_minimum bool` (Getränke = false), `active`.

**menu_items**: `category_id`, `number text` (z. B. „18a“, eindeutig pro Restaurant), `name`, `description`, `price_cents`, `image_path`, `allergens text[]`, `additives text[]`, `station` (überschreibt Kategorie, nullable), `is_available bool` (ausverkauft-Schalter), `active`, `sort`, `available_for text[]` (Teilmenge von `pickup`, `delivery`, `dine_in`; z. B. 1-l-Flaschen „nur zum Mitnehmen“ = `{pickup, delivery}`).

**modifier_groups**: `name` (z. B. „Fleisch“, „Ohne“, „Extra Zutat“), `kind` (`single` | `multi` | `remove`), `min_select`, `max_select`, `free_selections int default 0` (z. B. Partyblech: 4 Zutaten inklusive), `sort`.
**modifier_options**: `group_id`, `name`, `price_cents`, `is_default bool`, `sort`, `active`.
**item_modifier_groups**: `item_id`, `group_id`, `sort` (Gruppen werden wiederverwendet: „Pizza-Zutaten 0,50 €“ hängt an allen Pizzen).

**customers**: `phone_normalized` (unique pro Restaurant), `name`, `email`, `order_count`, `last_order_at`, `notes`. **customer_addresses**: `customer_id`, `street`, `zip`, `city`, `zone_id`, `hint`.

**orders**:
- `number int` (fortlaufend pro Restaurant **und Tag**, startet täglich bei 1; per Postgres-Funktion mit Sperre vergeben, nie im Client)
- `source` (`online` | `counter` | `phone`), `fulfillment` (`pickup` | `delivery` | `dine_in`)
- `status` (siehe Abschnitt 7)
- `scheduled_for timestamptz null` (Vorbestellung), `promised_at` (zugesagte Fertig-/Lieferzeit)
- `received_at`, `accepted_at`, `ready_at`, `out_for_delivery_at`, `completed_at`, `cancelled_at`, `cancel_reason`
- `customer_id`, Snapshot-Felder `customer_name`, `customer_phone`, `customer_email`, `delivery_street`, `delivery_zip`, `delivery_city`, `zone_id`, `delivery_hint`
- `note` (Hinweis für Küche/Fahrer, auch Allergien)
- `payment_method` (`cash` | `card_on_site`), `payment_status` (`open` | `paid`)
- `subtotal_cents`, `delivery_fee_cents`, `total_cents`
- `driver_id null → memberships`
- `tracking_token text unique` (mind. 24 zufällige Zeichen), `idempotency_key unique` (gegen Doppelklicks)
- `created_by` (Nutzer bei Theke/Telefon, null bei Online)

**order_items**: Snapshot! `menu_item_id` (nullable), `number`, `name`, `unit_price_cents` (inkl. Optionen), `quantity`, `station`, `note`, `done_at null`, `sort`.
**order_item_modifiers**: Snapshot `group_name`, `option_name`, `kind`, `price_cents`.

**order_events**: Protokoll jeder Statusänderung (`order_id`, `from_status`, `to_status`, `actor_user_id`, `meta jsonb`).

**subscriptions**: `restaurant_id`, `stripe_customer_id`, `stripe_subscription_id`, `plan`, `status`, `current_period_end`, `trial_end`.

**audit_log**: Wichtige Änderungen (Preise, Team, Einstellungen).

Nutze Postgres-Enums oder `check`-Constraints. Lege Indizes für die Hauptabfragen an (offene Bestellungen eines Restaurants nach Status/Zeit, Bestellungen eines Tages).

---

## 7. Bestellstatus (State Machine)

```
online:          received ──accept──► accepted ──► ready ──► completed (pickup / dine_in)
                    │                                 └──► out_for_delivery ──► completed (delivery)
                    └──reject──► rejected
theke/telefon:   startet direkt als accepted
jederzeit vor completed: cancel ──► cancelled (mit Grund)
```

- Übergänge **nur serverseitig** über eine Funktion (`transition_order(order_id, to_status, meta)`), die erlaubte Übergänge und Rechte prüft, Zeitstempel setzt und `order_events` schreibt.
- `accept` verlangt eine Fertigzeit: Buttons 15/20/30 min (Abholung) bzw. 30/45/60 min (Lieferung), Werte konfigurierbar. Bei Vorbestellung gilt `scheduled_for`, wenn später.
- **Auto-Ablehnung**: Wird eine Online-Bestellung nicht innerhalb von `auto_reject_minutes` angenommen, wird sie automatisch abgelehnt (Supabase `pg_cron` oder geplante Netlify-Funktion) und der Kunde sieht „Das Restaurant konnte die Bestellung nicht annehmen, bitte anrufen: …“.
- Artikel einzeln abhaken (`done_at`). Wenn alle Artikel einer Station fertig sind, ist die Station fertig. „Fertig“ für die ganze Bestellung setzt die Ausgabe/der Pass.

---

## 8. Geschäftsregeln (aus dem Prototyp, alle serverseitig durchgesetzt)

1. **Preise werden nur auf dem Server berechnet** aus `menu_items` + `modifier_options`. Der Client schickt nur IDs, Mengen und Notizen. Bei `free_selections` sind die ersten N gewählten Optionen kostenlos.
2. **Mindestbestellwert** pro Lieferzone, berechnet **ohne** Artikel aus Kategorien mit `counts_toward_minimum = false` (Getränke). Lieferzone ergibt sich aus Ort/PLZ. Liefergebühr der Zone kommt dazu. Fehlermeldung nennt den fehlenden Betrag.
3. **Öffnungszeiten** getrennt für Abholung und Lieferung, inkl. Ruhetag (Bodrum: Dienstag) und Ausnahmen. Annahme endet 10 Minuten vor Schluss (konfigurierbar).
4. **Vorbestellung**: Kunde wählt einen 15-Minuten-Slot (heute und die nächsten 2 Öffnungstage), frühestens Standardzeit + Puffer ab jetzt. Ist geschlossen, ist „so schnell wie möglich“ nicht wählbar.
5. **Pause-Schalter** („Gerade keine Online-Bestellungen“, z. B. bei Überlastung) mit optionaler Dauer.
6. **Ausverkauft**: Artikel und einzelne Optionen sofort deaktivierbar; der Shop aktualisiert live. Bestellung mit nicht verfügbarem Artikel wird abgelehnt mit klarer Meldung.
7. **Pflichtgruppen** (`min_select ≥ 1`, z. B. Fleisch Kalb/Hähnchen) mit Standardwert.
8. **Stammkunden**: Telefonnummer wird normalisiert (`+49…`); an der Theke füllt die Nummer Name und letzte Adresse automatisch aus.
9. **Bestellnummern** täglich ab 1, gut lesbar groß auf Abholmonitor und Kunden-Statusseite.
10. **Idempotenz**: Doppeltes Absenden erzeugt keine zweite Bestellung.
11. **Rate Limiting** auf dem öffentlichen Bestell-Endpunkt (z. B. 5 Bestellungen pro 10 Minuten pro IP + Telefonnummer) und Honeypot-Feld gegen Bots.
12. **Abo-Sperre**: Ist das Abo `suspended`, zeigt der Shop „Online-Bestellungen sind derzeit nicht verfügbar“ und das Dashboard einen Hinweis für den Inhaber. Bestehende Daten bleiben erhalten.

---

## 9. Oberflächen

### 9.1 Öffentlicher Shop (`{slug}.{{DOMAIN}}`), mobil zuerst
- Kopf: Logo, Name, Adresse, Telefon, Status-Pill („Geöffnet · Lieferung bis 21:30“ / „Geschlossen · Vorbestellen möglich“).
- Umschalter **Abholen / Liefern lassen**; bei Lieferung Ort/PLZ wählen, Hinweis auf Mindestbestellwert und Gebühr.
- Klebende Kategorieleiste mit Scroll-Spy, Suche nach Name **oder Nummer**.
- Artikel mit Nummer, Name, Beschreibung, Preis, Allergen-Kürzel (aufklappbare Legende).
- Artikel-Sheet: Optionsgruppen als Chips, „ohne …“ rot markiert, Menge, Notiz, Live-Preis.
- Schwebender Warenkorb-Button; Warenkorb-Sheet: Positionen ändern, Kontaktdaten, Adresse, Zeitwahl, Zahlart (bar / Karte vor Ort), Hinweisfeld (Allergien), Fehlerliste.
- Button-Text exakt **„Zahlungspflichtig bestellen“** (§ 312j BGB). Darunter Link zu AGB/Widerrufsinfo-Hinweis und Datenschutz des Restaurants.
- Nach Absenden: Statusseite `/bestellung/{token}` mit großer Bestellnummer, Schritten (gesendet → angenommen mit Uhrzeit → fertig/unterwegs → abgeschlossen), live per Supabase Realtime (Kanal nur für dieses Token, über eine RPC/Edge-Funktion, nicht über offene Tabellen-RLS).
- Warenkorb und Kontaktdaten in `localStorage` merken.
- Impressum und Datenschutz pro Restaurant (Pflicht). **Keine Tracking-Cookies, kein Analytics von Drittanbietern** → kein Cookie-Banner nötig.
- Branding: Logo + Markenfarbe des Restaurants; gut lesbar, Lighthouse Mobile ≥ 90.
- SEO: Titel/Description pro Restaurant, Open-Graph-Bild, `schema.org/Restaurant` mit Öffnungszeiten.

### 9.2 Dashboard (`app.{{DOMAIN}}`), Tablet zuerst (große Touch-Ziele ≥ 44 px)
Navigation: **Eingang · Theke · Küche · Ausgabe · Fahrer · Speisekarte · Liefergebiete · Zeiten · Statistik · Einstellungen**.

- **Eingang**: neue Online-Bestellungen oben, laut Ton + Browser-Benachrichtigung + Badge im Tab-Titel, bis jemand reagiert (Ton wiederholt sich alle 15 s). Karte zeigt Kunde, Telefon, Adresse, Artikel mit Optionen, Wunschzeit, Zahlart, Hinweis, Countdown bis Auto-Ablehnung. Buttons: Annehmen mit Zeit / Ablehnen mit Grund (vordefinierte Gründe). Einmal „Ton aktivieren“ antippen pro Gerät (Browser-Autoplay-Regel).
- **Theke** (Bestellung aufnehmen): links Kategorien + Artikelraster + Suchfeld „Nummer eingeben, Enter“; rechts Bon mit Mengen, Optionen, Abholung/Lieferung/Hier essen, Telefon mit Stammkunden-Autofill, Adresse mit Zonenprüfung, Notiz, Zahlart, „Bezahlt“-Haken, Rückgeldrechner bei Bar. Tastatur-Bedienung für Theke mit Hardware-Tastatur.
- **Küche (KDS)**: Ticket-Raster, älteste zuerst, Farbrand nach Wartezeit (grün < 12 min, gelb < 20 min, rot), Filter nach Station mit Zählern, Artikel antippen zum Abhaken, Station fertig / Bestellung fertig. Vorbestellungen erscheinen erst X Minuten vor `scheduled_for` (konfigurierbar, Standard 30). Dunkles Design, vollbildtauglich, Wake Lock.
- **Ausgabe / Abholmonitor**: zwei Spalten „In Zubereitung“ / „Abholbereit“ mit großen Nummern; eigener Vollbildmodus für einen TV im Gastraum (Route mit Anzeige-Token, kein Login nötig, nur Nummern, keine Namen).
- **Fahrer**: Liste fertiger Lieferungen, Fahrer zuweisen, „Unterwegs“, „Geliefert“; zu kassierender Betrag bei offener Zahlung; Link zu Google Maps mit Adresse. Mobile Fahrer-Ansicht nur mit eigenen Touren.
- **Speisekarte**: Kategorien und Artikel per Drag & Drop sortieren, bearbeiten, duplizieren, Optionsgruppen verwalten und zuordnen, Allergene/Zusatzstoffe wählen, Bild hochladen, ausverkauft-Schalter. **CSV-Import/-Export** (Spalten: number, category, name, description, price, station, allergens, additives, modifier_groups).
- **Liefergebiete**, **Öffnungszeiten** (Wochenraster + Ausnahmen), **Einstellungen** (Stammdaten, Logo, Farbe, Zahlarten, Zeiten-Buttons, Auto-Ablehnung, Texte, Impressum/Datenschutz), **Team** (einladen, Rolle ändern, entfernen), **Abo** (Stripe Customer Portal).
- **Statistik**: Zeitraum (Heute, Gestern, 7/30 Tage, eigener), Umsatz, Bestellungen, Ø Bon, Anteil Online/Theke/Telefon, Abholung/Lieferung/Hier, bar/Karte, Ø Annahme- und Zubereitungszeit, Umsatz pro Stunde und Wochentag, Top-Artikel, Liefergebiete, abgelehnte Bestellungen mit Gründen, CSV-Export. Hinweis „Kein steuerlicher Beleg“ in der Exportdatei.
- **Tagesübersicht** zum Feierabend: Summe pro Zahlart und offene Beträge (für den Abgleich mit ihrer echten Kasse).

### 9.3 Plattform-Admin (nur `platform_admin`)
Restaurants anlegen (inkl. Bodrum per Seed), Status/Abo sehen, sperren/entsperren, als Restaurant „ansehen“ (read-only Impersonation mit Audit-Log), einfache Kennzahlen (aktive Restaurants, Bestellungen gesamt, MRR aus Stripe).

### 9.4 Marketing-Seite + Registrierung (`{{DOMAIN}}`)
Kurze Landingpage (Nutzen: keine Provision, Küche ohne Zettel), Preise, Kontakt. Registrierung: Restaurant anlegen → Onboarding-Assistent (Stammdaten, Zeiten, Liefergebiete, Speisekarte per CSV oder manuell, Team einladen) → 14 Tage Testphase → Stripe Checkout.

---

## 10. Abo und Stripe

- Ein Produkt mit Preisen **Monatlich** und **Jährlich** (Beträge kommen aus Env/Stripe, nicht hart codiert). 14 Tage Testphase ohne Karte.
- Optional einmalige **Einrichtungsgebühr** als separater Stripe-Preis, den ich im Admin pro Restaurant auslösen kann.
- Webhooks (`checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.paid`, `invoice.payment_failed`) aktualisieren `subscriptions` und `restaurants.status`. Signatur prüfen, idempotent verarbeiten.
- `past_due`: Banner für den Inhaber, Shop läuft 7 Tage weiter; danach `suspended`.
- Rechnungen und Zahlungsdaten verwaltet das Stripe Customer Portal.

---

## 11. Sicherheit, Datenschutz, Recht (Deutschland)

- RLS auf allen Tabellen, Standard „deny“. Öffentliche Shop-Daten (aktive Kategorien/Artikel/Optionen, Öffnungszeiten, Zonen, Restaurant-Stammdaten) nur über eine schmale, lesende Sicht oder RPC. Bestellungen anlegen nur über eine Server Action/RPC mit Validierung.
- `service_role`-Key nur serverseitig (Webhooks, Cron). Nie im Browser.
- Tests, die beweisen: Nutzer von Restaurant A sieht nichts von Restaurant B; `kitchen` kann keine Preise ändern; Fahrer sieht nur eigene Touren; Tracking-Token zeigt nur die eine Bestellung.
- **DSGVO**: Supabase in der EU; Kundendaten nur für die Bestellung; Lösch-/Anonymisierungsjob für Kundendaten älter als 24 Monate (konfigurierbar); Export und Löschung eines Kunden auf Anfrage im Dashboard; Vorlage für den AV-Vertrag zwischen mir und dem Restaurant in `docs/legal/`.
- **Preisangaben** inkl. MwSt.; Liefergebühr vor dem Absenden sichtbar.
- **Allergene (LMIV)**: 14 Hauptallergene + Zusatzstoffe pflegbar und im Shop sichtbar, Hinweis „Bitte Allergien im Hinweisfeld angeben“.
- Pflichttexte (Impressum, Datenschutz) pro Restaurant; ohne Impressum kann der Shop nicht live geschaltet werden (Checkliste im Onboarding).
- Eingaben serverseitig mit Zod validieren, Ausgaben escapen, Content-Security-Policy setzen.

---

## 12. Referenzmaterial im Ordner `referenz/`

- `referenz/data.js` – **die komplette Speisekarte des Bodrum Grill-House (Karte 2026)**: 152 Artikel mit Nummern, Preisen, Beschreibungen, Kategorien, Optionsgruppen (Fleisch, Ohne, Pizza-Zutaten 0,50 €/1,50 €, Nudelsorte, Schnitzel Schwein/Pute usw.), Stationen, Lieferzonen mit Mindestbestellwerten (25/30/35/40 €, Gebühr 2 €) und Öffnungszeiten-Logik.
- `referenz/doener-kasse.html` – Prototyp des Dashboards (Theke, Küche mit Stationen, Ausgabe & Fahrer, Speisekarte, Statistik, Online-Eingang).
- `referenz/bestellen.html` – Prototyp des Kunden-Shops (Abholen/Liefern, Zonen, Mindestbestellwert, Zeitwahl, Statusseite).

Aufgaben daraus:
1. Schreibe ein Seed-Skript `supabase/seed/bodrum.ts`, das aus `data.js` das Restaurant Bodrum mit Speisekarte, Optionsgruppen, Zonen und Öffnungszeiten (Mo–So 11:30–22:00, Lieferung 12:00–21:30, Dienstag Ruhetag außer Feiertage) anlegt. Idempotent (mehrfach ausführbar).
2. Übernimm die Abläufe und Regeln, aber baue Oberflächen sauber mit shadcn/ui neu.
3. Prüfe die Regeln aus dem Prototyp gegen Abschnitt 8; bei Widerspruch gilt dieses Dokument.

Noch nicht bestätigte Annahmen im Prototyp (im Seed als „bitte prüfen“ markieren): die Saucen bei Nr. 85, die „Ohne“-Listen, die Zuordnung der Stationen.

---

## 13. Phasen mit Abnahmekriterien

**Phase 0 – Fundament**
Repo, pnpm, Next.js, Tailwind, shadcn/ui, ESLint/Prettier, Vitest, Playwright, Supabase lokal, `.env.example`, `CLAUDE.md`, `README.md`, CI (GitHub Actions: typecheck, lint, test), Netlify-Konfiguration, Middleware für Subdomains.
✅ `pnpm dev` läuft, `bodrum.localhost:3000` und `app.localhost:3000` zeigen unterschiedliche Platzhalter, CI grün.

**Phase 1 – Datenbank, Auth, Rollen**
Alle Migrationen, RLS, Funktionen (`next_order_number`, `transition_order`, `place_order`), generierte Typen, Login/Logout, Einladungen, Rollen-Guards, Seed Bodrum + Testnutzer je Rolle.
✅ RLS-Tests grün, Seed lädt alle 152 Artikel, jeder Testnutzer sieht nur, was seine Rolle darf.

**Phase 2 – Speisekarte & Stammdaten verwalten**
Speisekarte, Optionsgruppen, CSV-Import/-Export, Zeiten, Liefergebiete, Einstellungen, Logo-Upload.
✅ Preisänderung im Dashboard erscheint sofort im Shop; CSV-Export → Import ergibt identische Karte.

**Phase 3 – Öffentlicher Shop + Bestellung**
Shop, Artikel-Sheet, Warenkorb, Regeln aus Abschnitt 8, `place_order`, Statusseite mit Realtime, Bestätigungs-E-Mail (wenn E-Mail angegeben).
✅ E2E-Test: Lieferung nach Mechernich unter 30 € wird abgelehnt, darüber angenommen; Gesamtpreis serverseitig korrekt inkl. Extras und Gebühr; Doppelklick erzeugt eine Bestellung.

**Phase 4 – Eingang, Küche, Ausgabe, Fahrer**
Realtime-Eingang mit Ton, Annehmen/Ablehnen, Auto-Ablehnung, KDS mit Stationen, Abholmonitor (auch TV-Modus), Fahreransicht.
✅ E2E: Online-Bestellung erscheint in < 2 s im Eingang, nach Annahme in der Küche, Statusseite des Kunden springt live mit.

**Phase 5 – Theke & Telefon**
Thekenbestellung mit Nummernsuche, Stammkunden, Zonenprüfung, Rückgeldrechner, „Bezahlt“-Markierung.
✅ Eine Bestellung mit 5 Artikeln ist per Tastatur (Nummer + Enter) in unter 30 Sekunden erfasst.

**Phase 6 – Statistik & Tagesübersicht**
✅ Zahlen stimmen mit einer SQL-Kontrollabfrage überein (Test).

**Phase 7 – Abo, Onboarding, Admin, Marketing-Seite**
Stripe Billing komplett, Testphase, Sperrlogik, Onboarding-Assistent, Plattform-Admin, Landingpage.
✅ Mit Stripe-Testkarte: Restaurant registrieren → Testphase → Abo abschließen → Zahlung fehlschlagen lassen → Banner → Sperre.

**Phase 8 – Härtung & Go-Live**
Rate Limits, CSP, Sentry, Datenlöschjob, Barrierefreiheit (Tastatur, Kontrast, Labels), Lighthouse, Backups geprüft, Go-Live-Checkliste in `docs/GO-LIVE.md` (Domain, Wildcard-DNS, Netlify, Supabase-Produktionsprojekt, Stripe Live-Keys, Resend-Domain, Impressum Bodrum).
✅ Checkliste abgearbeitet, Bodrum live.

---

## 14. Später (nicht im MVP, aber Architektur nicht verbauen)

Online-Zahlung im Shop (Stripe Connect, Apple Pay/PayPal), Bondrucker in der Küche (ESC/POS über lokale Bridge), SMS-Benachrichtigung, Gutscheine/Rabattcodes, Treuepunkte, Tischbestellung per QR-Code, eigene App (PWA zuerst), Google-Bewertungs-Anfrage nach Abholung, mehrere Standorte pro Inhaber, Anbindung an zertifizierte Kassensysteme.

---

## 15. Start

1. Lies dieses Dokument und `referenz/` vollständig.
2. Gib mir eine kurze Zusammenfassung, deine Ordnerstruktur und alle Fragen, die du **vor** Phase 0 wirklich brauchst (höchstens 5).
3. Danach beginne mit Phase 0.
