import type { LiveOrder } from './useLiveOrders';
import type { ModifierSnapshot } from '@/lib/types';
import { eur } from '@/lib/money';

export const FULFILL_LABEL: Record<string, string> = { pickup: 'Abholung', delivery: 'Lieferung', dine_in: 'Hier essen' };
export const SOURCE_LABEL: Record<string, string> = { online: 'Online', counter: 'Theke', phone: 'Telefon' };
export const PAY_LABEL: Record<string, string> = { cash: 'Bar', card_on_site: 'Karte vor Ort', online: 'Online' };
export const STATION_LABEL: Record<string, string> = { grill: 'Grill', pizza: 'Pizza', kitchen: 'Küche', counter: 'Theke' };
export const STATUS_LABEL: Record<string, string> = { awaiting_payment: 'Zahlung läuft', received: 'Neu', accepted: 'In Arbeit', ready: 'Fertig', out_for_delivery: 'Unterwegs', completed: 'Abgeschlossen', rejected: 'Abgelehnt', cancelled: 'Storniert' };

export const minsSince = (iso: string | null) => iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000)) : 0;
export const hhmm = (iso: string | null, tz = 'Europe/Berlin') => iso ? new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: tz }) : '';

export function Mods({ mods, note, big }: { mods: ModifierSnapshot[]; note?: string | null; big?: boolean }) {
  if (!mods.length && !note) return null;
  const remove = mods.filter(m => m.kind === 'remove'), rest = mods.filter(m => m.kind !== 'remove');
  return (
    <div className={big ? 'text-base' : 'text-sm'}>
      {rest.length > 0 && <span>{rest.map(m => m.option).join(', ')}</span>}
      {remove.length > 0 && <span className="font-bold text-bad">{rest.length ? ' · ' : ''}ohne {remove.map(m => m.option).join(', ')}</span>}
      {note && <span className="font-semibold text-warn"> · „{note}“</span>}
    </div>
  );
}

export function TypeTag({ o }: { o: LiveOrder }) {
  const cls = o.fulfillment === 'delivery' ? 'bg-info-soft text-info' : o.fulfillment === 'pickup' ? 'bg-ok-soft text-ok' : 'bg-surface-2 text-fg';
  return (
    <span className="flex flex-wrap gap-1">
      <span className={`pill ${cls}`}>{FULFILL_LABEL[o.fulfillment]}</span>
      {o.source === 'online' && <span className="pill bg-brand text-brand-ink">Online</span>}
      {o.scheduled_for && <span className="pill bg-warn-soft text-warn">Vorbestellt</span>}
    </span>
  );
}

export function PayLine({ o }: { o: LiveOrder }) {
  const paid = o.payment_status === 'paid';
  return <span className={`text-sm font-semibold ${paid ? 'text-ok' : 'text-fg'}`}>{eur(o.total_cents)} · {PAY_LABEL[o.payment_method]}{paid ? ' · bezahlt' : o.payment_method === 'online' ? '' : ' · offen'}</span>;
}
