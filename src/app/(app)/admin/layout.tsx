import { notFound } from 'next/navigation';
import { getUser } from '@/lib/auth';

// Solo para administradores. Para cualquier otra cuenta, estas páginas «no existen».
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user?.isAdmin) notFound();
  return children;
}
