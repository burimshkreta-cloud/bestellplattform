/** Normalizes German phone numbers to +49… so regulars are recognized however they type it. */
export function normalizePhone(input: string): string {
  let d = input.replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (d.startsWith('0')) d = '+49' + d.slice(1);
  if (!d.startsWith('+') && d.length > 0) d = '+49' + d;
  return d;
}
export const isPlausiblePhone = (p: string) => /^\+\d{8,15}$/.test(normalizePhone(p));
