const fmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
export const eur = (cents: number) => fmt.format(cents / 100);
/** Parses "12,50" or "12.50" into cents; returns null when invalid. */
export function parseEuro(input: string): number | null {
  const s = input.trim().replace(/\s|€/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}
