import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { OPERATOR } from '@/lib/operator';
import { APP_NAME } from '@/lib/env';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/** Renders the small markdown subset used in docs/legal (headings, lists, tables, paragraphs). */
export function renderLegal(file: string) {
  const vars: Record<string, string> = { BETREIBER: `${OPERATOR.name}, Inhaber ${OPERATOR.owner}`, PRODUKT: APP_NAME, ADRESSE: `${OPERATOR.street}, ${OPERATOR.city}`, EMAIL: OPERATOR.email, DATUM: new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) };
  const src = fs.readFileSync(path.join(process.cwd(), 'docs/legal', file), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? k);
  const out: string[] = []; let list: 'ul' | 'ol' | null = null; let table: string[][] | null = null;
  const close = () => { if (list) out.push(`</${list}>`); list = null; if (table) { out.push('<div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr>' + table[0].map(c => `<th class="border-b border-line p-2 text-left">${inline(c)}</th>`).join('') + '</tr></thead><tbody>' + table.slice(1).map(r => '<tr>' + r.map(c => `<td class="border-b border-line p-2">${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>'); table = null; } };
  for (const line of src.split('\n')) {
    const l = line.trim();
    if (!l) { close(); continue; }
    if (l.startsWith('|')) { if (/^\|[\s-|]+\|$/.test(l)) continue; (table ??= []).push(l.slice(1, -1).split('|').map(c => c.trim())); continue; }
    if (l.startsWith('# ')) { close(); out.push(`<h1 class="font-display text-3xl font-extrabold">${inline(l.slice(2))}</h1>`); continue; }
    if (l.startsWith('## ')) { close(); out.push(`<h2 class="mt-6 font-display text-xl font-extrabold">${inline(l.slice(3))}</h2>`); continue; }
    const ol = l.match(/^\d+\.\s+(.*)/), ul = l.match(/^-\s+(.*)/);
    if (ol || ul) { const t = ol ? 'ol' : 'ul'; if (list !== t) { close(); out.push(`<${t} class="${t === 'ol' ? 'list-decimal' : 'list-disc'} ml-5 flex flex-col gap-1">`); list = t; } out.push(`<li>${inline((ol ?? ul)![1])}</li>`); continue; }
    close(); out.push(`<p class="mt-2">${inline(l)}</p>`);
  }
  close();
  return out.join('\n');
}
