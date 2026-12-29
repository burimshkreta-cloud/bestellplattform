import { fromZonedTime } from 'date-fns-tz';

export type HourRow = { kind: string; weekday: number; opens: string; closes: string };
export type ClosureRow = { date: string; open_override: boolean };
export type Kind = 'pickup' | 'delivery';

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Wall-clock parts of a moment in a time zone. */
export function zoned(date: Date, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(date).map(x => [x.type, x.value]));
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { ymd: `${p.year}-${p.month}-${p.day}`, weekday, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function addDays(ymd: string, n: number) {
  const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const weekdayOf = (ymd: string) => new Date(ymd + 'T12:00:00Z').getUTCDay();

/** Opening windows (minutes after midnight) for a local date. */
export function windowsFor(ymd: string, kind: Kind, hours: HourRow[], closures: ClosureRow[]): [number, number][] {
  const c = closures.find(x => x.date === ymd);
  if (c && !c.open_override) return [];
  let wd = weekdayOf(ymd);
  let rows = hours.filter(h => h.kind === kind && h.weekday === wd);
  if (!rows.length && c?.open_override) {
    // Open on a normal rest day (e.g. public holiday): use the hours of the previous day that has any.
    for (let i = 1; i < 7 && !rows.length; i++) { wd = (wd + 6) % 7; rows = hours.filter(h => h.kind === kind && h.weekday === wd); }
  }
  return rows.map(r => [toMin(r.opens), toMin(r.closes)] as [number, number]).sort((a, b) => a[0] - b[0]);
}

/** True when orders "as soon as possible" can be taken now. */
export function isOpenNow(now: Date, tz: string, kind: Kind, hours: HourRow[], closures: ClosureRow[], bufferMin = 10) {
  const z = zoned(now, tz);
  return windowsFor(z.ymd, kind, hours, closures).some(([o, c]) => z.minutes >= o && z.minutes < c - bufferMin);
}

/** Closing time today as "HH:MM" for the window we are in, if open. */
export function closesAt(now: Date, tz: string, kind: Kind, hours: HourRow[], closures: ClosureRow[]) {
  const z = zoned(now, tz);
  const w = windowsFor(z.ymd, kind, hours, closures).find(([o, c]) => z.minutes >= o && z.minutes < c);
  return w ? `${String(Math.floor(w[1] / 60)).padStart(2, '0')}:${String(w[1] % 60).padStart(2, '0')}` : null;
}

/** Pre-order slots (15 min) over the next `days` local days, starting at now + lead minutes. */
export function slots(now: Date, tz: string, kind: Kind, hours: HourRow[], closures: ClosureRow[], leadMin: number, days = 3, step = 15, max = 40): string[] {
  const out: string[] = [];
  const earliest = now.getTime() + leadMin * 60000;
  const today = zoned(now, tz).ymd;
  for (let d = 0; d < days && out.length < max; d++) {
    const ymd = addDays(today, d);
    for (const [o, c] of windowsFor(ymd, kind, hours, closures)) {
      for (let m = Math.ceil(o / step) * step; m <= c - step && out.length < max; m += step) {
        const hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(m % 60).padStart(2, '0');
        const t = fromZonedTime(`${ymd}T${hh}:${mm}:00`, tz);
        if (t.getTime() >= earliest) out.push(t.toISOString());
      }
    }
  }
  return out;
}

/** True when a requested pre-order time is one of the allowed slots (tolerates small clock differences). */
export function isValidSlot(iso: string, now: Date, tz: string, kind: Kind, hours: HourRow[], closures: ClosureRow[], leadMin: number) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  return slots(new Date(now.getTime() - 5 * 60000), tz, kind, hours, closures, leadMin, 4, 15, 400).some(s => Math.abs(new Date(s).getTime() - t) < 60000);
}

export const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
