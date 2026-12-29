'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Inbox, ClipboardList, ChefHat, PackageCheck, Bike, BookOpen, Clock, BarChart3, Settings, Users, CreditCard, LogOut } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import type { Role } from '@/lib/types';
import { useIncomingCount } from './useLiveOrders';

const ITEMS: { href: string; label: string; icon: React.ComponentType<{ size?: number }>; roles: Role[] }[] = [
  { href: 'eingang', label: 'Eingang', icon: Inbox, roles: ['owner', 'manager', 'staff'] },
  { href: 'theke', label: 'Theke', icon: ClipboardList, roles: ['owner', 'manager', 'staff'] },
  { href: 'kueche', label: 'Küche', icon: ChefHat, roles: ['owner', 'manager', 'staff', 'kitchen'] },
  { href: 'ausgabe', label: 'Ausgabe', icon: PackageCheck, roles: ['owner', 'manager', 'staff', 'kitchen'] },
  { href: 'fahrer', label: 'Fahrer', icon: Bike, roles: ['owner', 'manager', 'staff', 'driver'] },
  { href: 'speisekarte', label: 'Speisekarte', icon: BookOpen, roles: ['owner', 'manager', 'staff'] },
  { href: 'zeiten', label: 'Zeiten & Gebiete', icon: Clock, roles: ['owner', 'manager'] },
  { href: 'statistik', label: 'Statistik', icon: BarChart3, roles: ['owner', 'manager'] },
  { href: 'einstellungen', label: 'Einstellungen', icon: Settings, roles: ['owner', 'manager'] },
  { href: 'team', label: 'Team', icon: Users, roles: ['owner'] },
  { href: 'abo', label: 'Abo', icon: CreditCard, roles: ['owner'] },
];

export default function DashNav({ rid, role, name, app }: { rid: string; role: Role; name: string; app: string }) {
  const path = usePathname();
  const incoming = useIncomingCount(rid, role !== 'driver' && role !== 'kitchen');
  return (
    <header className="gutter sticky top-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface py-2" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
      <Link href={`/app/${rid}`} className="leading-tight">
        <span className="block font-display text-lg font-extrabold">{name}</span>
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">{app}</span>
      </Link>
      <nav className="-mx-1 flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Bereiche">
        {ITEMS.filter(i => i.roles.includes(role)).map(i => {
          const active = path.startsWith(`/app/${rid}/${i.href}`);
          const Icon = i.icon;
          return (
            <Link key={i.href} href={`/app/${rid}/${i.href}`} aria-current={active ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ${active ? 'bg-fg text-bg' : 'text-muted hover:bg-surface-2'}`}>
              <Icon size={16} />{i.label}
              {i.href === 'eingang' && incoming > 0 && <span className="num rounded-full bg-bad px-1.5 text-xs text-white">{incoming}</span>}
            </Link>
          );
        })}
      </nav>
      <button className="btn btn-ghost btn-sm" onClick={async () => { await supabaseBrowser().auth.signOut(); location.href = '/app/login'; }}><LogOut size={14} />Abmelden</button>
    </header>
  );
}
