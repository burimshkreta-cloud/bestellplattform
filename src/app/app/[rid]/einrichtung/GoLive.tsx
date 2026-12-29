'use client';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';
export default function GoLive({ rid, ready, live }: { rid: string; ready: boolean; live: boolean }) {
  const [isLive, setLive] = useState(live); const [err, setErr] = useState<string | null>(null);
  const toggle = async () => { const { error } = await supabaseBrowser().from('restaurants').update({ setup_complete: !isLive }).eq('id', rid); if (error) setErr(error.message); else setLive(!isLive); };
  if (isLive) return <div className="card flex items-center justify-between p-4"><span className="font-semibold text-ok">✓ Der Shop ist live.</span><button className="btn btn-ghost btn-sm" onClick={toggle}>Shop wieder verbergen</button></div>;
  return <div className="flex flex-col gap-2"><button className="btn btn-brand" disabled={!ready} onClick={toggle}>Shop live schalten</button>{!ready && <p className="text-sm text-muted">Erst die Pflichtschritte erledigen.</p>}{err && <p className="text-sm text-bad">{err}</p>}</div>;
}
