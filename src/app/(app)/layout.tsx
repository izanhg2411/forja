import { redirect } from 'next/navigation';
import { AppNav } from '@/components/AppNav';
import { getDb } from '@/db';
import { getUser } from '@/lib/auth';
import { pendingCount } from '@/lib/social';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/entrar');
  return (
    <>
      <AppNav name={user.name} isDemo={user.isDemo} isAdmin={user.isAdmin} pending={user.isDemo ? 0 : await pendingCount(await getDb(), user.id)} />
      <main className="app-main container">{children}</main>
    </>
  );
}
