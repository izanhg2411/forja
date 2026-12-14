import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AuthForm } from '@/components/AuthForm';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = pageMeta({ path: '/registro', title: 'Crear cuenta gratis', description: 'Crea tu cuenta gratis en IronRivals: apunta tus entrenos, mira tu rango de fuerza en cada músculo y reta a tus amigos del gimnasio.' });

export default async function Page() {
  if (await getUser()) redirect('/entrenar');
  return <Suspense><AuthForm mode="registro" /></Suspense>;
}
