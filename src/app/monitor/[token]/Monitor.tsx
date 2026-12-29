'use client';
import { useEffect, useState } from 'react';

export default function Monitor({ token, name }: { token: string; name: string }) {
  const [d, setD] = useState<{ prep: number[]; ready: number[] }>({ prep: [], ready: [] });
  useEffect(() => {
    const load = () => fetch(`/api/monitor/${token}`, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x && setD(x)).catch(() => {});
    load(); const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [token]);
  return (
    <main className="kds-dark grid min-h-full grid-rows-[auto_1fr] gap-6 bg-bg p-8 text-fg">
      <h1 className="font-display text-4xl font-extrabold">{name}</h1>
      <div className="grid grid-cols-2 gap-8">
        <section className="rounded-3xl bg-surface p-8"><h2 className="font-display text-4xl font-extrabold text-muted">In Zubereitung</h2>
          <div className="mt-6 flex flex-wrap gap-4">{d.prep.map(n => <span key={n} className="num rounded-2xl bg-surface-2 px-6 py-2 text-7xl font-bold">{n}</span>)}</div></section>
        <section className="rounded-3xl bg-ok-soft p-8"><h2 className="font-display text-4xl font-extrabold text-ok">Abholbereit</h2>
          <div className="mt-6 flex flex-wrap gap-4">{d.ready.map(n => <span key={n} className="num rounded-2xl bg-ok px-6 py-2 text-7xl font-bold text-white">{n}</span>)}</div></section>
      </div>
    </main>
  );
}
