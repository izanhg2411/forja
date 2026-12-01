import { redirect } from 'next/navigation';
import { AppNav } from '@/components/AppNav';
import { getUser } from '@/lib/auth';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/entrar');
  return (
    <>
      <AppNav name={user.name} isDemo={user.isDemo} isAdmin={user.isAdmin} />
      <main className="app-main container">{children}</main>
    </>
  );
}
