import type { Metadata } from 'next';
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

// lo de dentro de la app es privado: fuera de los buscadores aunque alguien enlace una URL
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/entrar');
  // la primera vez, el registro de perfil (género, edad, altura y peso)
  if (!user.onboardedAt && !user.isDemo && !user.impersonator) redirect('/bienvenida');
  // las dos consultas del marco, a la vez
  const db = await getDb();
  const [pending, adminUnread] = await Promise.all([
    user.isDemo ? 0 : pendingCount(db, user.id),
    user.isAdmin && !user.impersonator ? unreadMessages(db) : 0,
  ]);
  return (
    <>
      {user.impersonator && <ImpersonationBanner name={user.name} admin={user.impersonator.name} />}
      <AppNav userId={user.id} name={user.name} isDemo={user.isDemo} isAdmin={user.isAdmin} pending={pending} today={todayMadrid()} adminUnread={adminUnread} />
      <main className="app-main container">{children}</main>
      <HelpButton {...contactChannels()} />
    </>
  );
}
