import { APP_NAME } from '@/lib/env';

/** Default privacy notice for a shop. The restaurant should review it; it is not legal advice. */
export function defaultPrivacy(r: { name: string; street: string | null; zip: string | null; city: string | null; phone: string | null; email: string | null; pay_online?: boolean }) {
  return `Verantwortlich
${r.name}, ${r.street ?? ''}, ${r.zip ?? ''} ${r.city ?? ''}, Telefon ${r.phone ?? ''}${r.email ? ', E-Mail ' + r.email : ''}

Welche Daten wir verarbeiten
Wenn Sie bestellen, verarbeiten wir Name, Telefonnummer, bei Lieferung die Adresse, optional Ihre E-Mail-Adresse, die bestellten Speisen, Ihren Hinweis und die Zahlungsart. Wir nutzen diese Daten nur, um Ihre Bestellung zuzubereiten, auszuliefern und bei Rückfragen anzurufen (Art. 6 Abs. 1 lit. b DSGVO). Bestelldaten bewahren wir für steuerliche Nachweise so lange auf, wie es gesetzlich vorgeschrieben ist. Kundendaten ohne neue Bestellung werden spätestens nach 24 Monaten gelöscht.

Wiederkehrende Kunden
Damit Sie Ihre Adresse nicht jedes Mal angeben müssen, speichern wir Name, Telefonnummer und letzte Lieferadresse (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO). Sie können jederzeit die Löschung verlangen.

Dienstleister
Das Bestellsystem wird von ${APP_NAME} als Auftragsverarbeiter betrieben. Die Daten liegen auf Servern in der EU (Supabase, Frankfurt). Die Website wird über Netlify ausgeliefert.${r.pay_online ? ' Bei Online-Zahlung verarbeitet Stripe Payments Europe Ltd. die Zahlungsdaten; wir erhalten keine Kartendaten.' : ''} Bei Lieferungen mit Live-Status wird der Standort des Fahrers nur während der Fahrt zu Ihnen angezeigt. Kartendaten stammen von OpenStreetMap.

Cookies und Tracking
Wir verwenden keine Tracking- oder Werbe-Cookies. Ihr Warenkorb und Ihre Kontaktdaten werden nur lokal in Ihrem Browser gespeichert, damit Sie sie beim nächsten Besuch nicht neu eingeben müssen.

Ihre Rechte
Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren. Wenden Sie sich dazu an die oben genannten Kontaktdaten.`;
}
