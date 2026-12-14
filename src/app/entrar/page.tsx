import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AuthForm } from '@/components/AuthForm';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = pageMeta({ path: '/entrar', title: 'Entrar', description: 'Inicia sesión en IronRivals para seguir apuntando tus entrenos, o prueba la demo con datos de ejemplo sin crear cuenta.' });

export default async function Page() {
  if (await getUser()) redirect('/entrenar');
  return <Suspense><AuthForm mode="entrar" /></Suspense>;
}
