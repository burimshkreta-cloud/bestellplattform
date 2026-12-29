import { requireMember } from '@/lib/auth';
import DashNav from '@/components/dash/DashNav';
import { APP_NAME } from '@/lib/env';

export default async function DashLayout({ children, params }: { children: React.ReactNode; params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { restaurant, role } = await requireMember(rid);
  const trialLeft = Math.ceil((new Date(restaurant.trial_ends_at).getTime() - Date.now()) / 86400000);
  return (
    <div className="flex min-h-full flex-col">
      <DashNav rid={rid} role={role} name={restaurant.name} app={APP_NAME} />
      {restaurant.status === 'past_due' && role === 'owner' && <div className="gutter bg-warn-soft py-2 text-sm font-semibold">Die letzte Zahlung für das Abo ist fehlgeschlagen. Bitte unter <a className="underline" href={`/app/${rid}/abo`}>Abo</a> die Zahlungsart prüfen, sonst wird der Online-Shop pausiert.</div>}
      {restaurant.status === 'suspended' && <div className="gutter bg-bad-soft py-2 text-sm font-semibold">Der Online-Shop ist pausiert, weil kein aktives Abo besteht.{role === 'owner' && <> <a className="underline" href={`/app/${rid}/abo`}>Abo abschließen</a></>}</div>}
      {restaurant.status === 'trial' && role === 'owner' && <div className="gutter bg-info-soft py-2 text-sm font-semibold">{trialLeft > 0 ? `Testphase: noch ${trialLeft} ${trialLeft === 1 ? 'Tag' : 'Tage'}.` : 'Die Testphase ist abgelaufen, der Shop nimmt keine Bestellungen an.'} <a className="underline" href={`/app/${rid}/abo`}>Abo abschließen</a></div>}
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
