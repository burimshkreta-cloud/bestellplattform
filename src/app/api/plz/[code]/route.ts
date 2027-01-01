import { NextResponse } from 'next/server';

/** Town name(s) for a German postcode, via the open OpenPLZ API. Only used to show "Nach 50667 Köln liefern wir nicht". */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^\d{5}$/.test(code)) return NextResponse.json({ names: [] }, { status: 400 });
  try {
    const res = await fetch(`https://openplzapi.org/de/Localities?postalCode=${code}`, { next: { revalidate: 60 * 60 * 24 * 30 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return NextResponse.json({ names: [] });
    const data = (await res.json()) as { name?: string }[];
    const names = [...new Set((Array.isArray(data) ? data : []).map(d => d.name).filter((n): n is string => !!n))].slice(0, 5);
    return NextResponse.json({ names }, { headers: { 'Cache-Control': 'public, max-age=86400' } });
  } catch {
    return NextResponse.json({ names: [] });
  }
}
