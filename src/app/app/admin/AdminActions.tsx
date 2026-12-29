'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { adminSetStatus, adminJoin } from './actions';
export default function AdminActions({ rid, status }: { rid: string; status: string }) {
  const [p, start] = useTransition(); const router = useRouter();
  return (
    <div className="flex flex-wrap justify-end gap-1">
      <button className="btn btn-ghost btn-sm" disabled={p} onClick={() => start(async () => { await adminJoin(rid); router.push(`/app/${rid}/eingang`); })}>Ansehen</button>
      {status === 'trial' && <button className="btn btn-ghost btn-sm" disabled={p} onClick={() => start(() => adminSetStatus(rid, 'trial', 14))}>+14 Tage</button>}
      {status !== 'suspended' ? <button className="btn btn-ghost btn-sm" disabled={p} onClick={() => start(() => adminSetStatus(rid, 'suspended'))}>Sperren</button>
        : <button className="btn btn-ghost btn-sm" disabled={p} onClick={() => start(() => adminSetStatus(rid, 'active'))}>Entsperren</button>}
    </div>
  );
}
