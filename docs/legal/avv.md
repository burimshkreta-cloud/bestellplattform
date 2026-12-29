# Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO)

Stand: {{DATUM}} · Vorlage, vor Verwendung anwaltlich prüfen lassen.

Zwischen dem Gastronomiebetrieb (Verantwortlicher, „Auftraggeber“) und {{BETREIBER}} (Auftragsverarbeiter, „Auftragnehmer“).

## 1. Gegenstand und Dauer
Der Auftragnehmer betreibt für den Auftraggeber die Bestellsoftware {{PRODUKT}}. Die Verarbeitung dauert so lange wie der Hauptvertrag.

## 2. Art und Zweck der Verarbeitung
Speicherung und Anzeige von Bestellungen, Kundendaten für wiederkehrende Bestellungen, Zuordnung von Lieferungen an Fahrer, Anzeige des Fahrerstandorts für den Endkunden während der Lieferung, Statistik für den Auftraggeber.

## 3. Betroffene und Datenarten
- Endkunden: Name, Telefonnummer, E-Mail (optional), Lieferadresse, Bestellinhalt, Hinweise (können Gesundheitsangaben wie Allergien enthalten), Zahlungsart und -status (keine Kartendaten).
- Beschäftigte des Auftraggebers: Name, E-Mail, Rolle, bei Fahrern der Standort während freigegebener Fahrten.

## 4. Pflichten des Auftragnehmers
1. Verarbeitung nur auf dokumentierte Weisung des Auftraggebers; die Weisungen sind durch den Hauptvertrag und die Einstellungen der Software festgelegt.
2. Vertraulichkeitsverpflichtung aller Personen mit Zugriff.
3. Technische und organisatorische Maßnahmen nach Anlage 1.
4. Unterstützung bei Betroffenenrechten (Auskunft, Löschung, Export) und bei Datenpannen; Meldung von Datenpannen unverzüglich, spätestens innerhalb von 24 Stunden nach Kenntnis.
5. Löschung oder Rückgabe aller Daten nach Vertragsende, soweit keine Aufbewahrungspflicht besteht.
6. Nachweis der Einhaltung dieser Pflichten auf Anfrage.

## 5. Unterauftragsverarbeiter
Der Auftraggeber stimmt folgenden Unterauftragsverarbeitern zu:

| Dienstleister | Zweck | Ort |
|---|---|---|
| Supabase Inc. | Datenbank, Anmeldung | Rechenzentrum Frankfurt (EU) |
| Netlify Inc. | Auslieferung der Website | EU/USA, EU-Standardvertragsklauseln |
| Stripe Payments Europe Ltd. | Abo-Abrechnung des Auftraggebers | Irland (EU) |
| Resend / E-Mail-Dienst | Versand von Einladungen und Bestätigungen | EU/USA, EU-Standardvertragsklauseln |

Über neue Unterauftragsverarbeiter informiert der Auftragnehmer mindestens 30 Tage vorher; der Auftraggeber kann aus wichtigem Grund widersprechen.

Online-Zahlungen der Endkunden laufen über das eigene Stripe-Konto des Auftraggebers; Stripe ist insoweit kein Unterauftragsverarbeiter des Auftragnehmers.

## 6. Löschfristen
Kundendaten ohne neue Bestellung werden nach 24 Monaten automatisch gelöscht, zugehörige Bestellungen anonymisiert. Fahrerstandorte werden nur als jeweils letzter Standort gespeichert.

## Anlage 1: Technische und organisatorische Maßnahmen
- Hosting in zertifizierten Rechenzentren (ISO 27001, SOC 2) in der EU.
- Verschlüsselte Übertragung (TLS) und verschlüsselte Speicherung.
- Mandantentrennung auf Datenbankebene (Row Level Security): jedes Restaurant sieht nur eigene Daten.
- Rollenkonzept (Inhaber, Leitung, Personal, Küche, Fahrer) nach dem Prinzip der minimalen Rechte.
- Protokollierung von Statusänderungen und administrativen Zugriffen.
- Tägliche Datensicherung durch den Hosting-Anbieter.
- Kein Tracking, keine Werbe-Cookies im Bestellshop.
