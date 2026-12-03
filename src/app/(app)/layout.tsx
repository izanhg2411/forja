import { redirect } from 'next/navigation';
import { AppNav } from '@/components/AppNav';
import { ImpersonationBanner } from '@/components/ImpersonationBanner';
import { getDb } from '@/db';
import { getUser } from '@/lib/auth';
import { pendingCount } from '@/lib/social';
import { unreadMessages } from '@/lib/contact';
import { todayMadrid } from '@/lib/data';
import { HelpButton } from '@/components/HelpButton';
import { contactChannels } from '@/lib/channels';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/entrar');
  // la primera vez, el registro de perfil (género, edad, altura y peso)
  if (!user.onboardedAt && !user.isDemo && !user.impersonator) redirect('/bienvenida');
  return (
    <>
      {user.impersonator && <ImpersonationBanner name={user.name} admin={user.impersonator.name} />}
      <AppNav userId={user.id} name={user.name} isDemo={user.isDemo} isAdmin={user.isAdmin} pending={user.isDemo ? 0 : await pendingCount(await getDb(), user.id)} today={todayMadrid()} adminUnread={user.isAdmin && !user.impersonator ? await unreadMessages(await getDb()) : 0} />
      <main className="app-main container">{children}</main>
      <HelpButton {...contactChannels()} />
    </>
  );
}
