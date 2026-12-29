import Link from 'next/link';
import { renderLegal } from '@/lib/markdown';
export const dynamic = 'force-static';
export const metadata = { title: 'Datenschutz' };
export default function Page() {
  return <main className="gutter mx-auto max-w-3xl py-10 leading-relaxed"><Link href="/" className="text-sm font-semibold underline">← Startseite</Link><div className="mt-6" dangerouslySetInnerHTML={{ __html: renderLegal('datenschutz-plattform.md') }} /></main>;
}
