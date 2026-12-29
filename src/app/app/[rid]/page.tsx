import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/auth';
export default async function DashHome({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const { role, restaurant } = await requireMember(rid);
  if (role === 'kitchen') redirect(`/app/${rid}/kueche`);
  if (role === 'driver') redirect(`/app/${rid}/fahrer`);
  if (role === 'owner' && !restaurant.setup_complete) redirect(`/app/${rid}/einrichtung`);
  redirect(`/app/${rid}/eingang`);
}
