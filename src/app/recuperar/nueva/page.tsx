import type { Metadata } from 'next';
import Link from 'next/link';
import { RecoverForm } from '@/components/RecoverForm';

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <main className="container" style={{ maxWidth: 440, padding: '3rem 0' }}><p>Falta el enlace. <Link href="/recuperar">Pide uno nuevo</Link>.</p></main>;
  return <RecoverForm token={token} />;
}
