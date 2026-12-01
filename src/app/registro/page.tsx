import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AuthForm } from '@/components/AuthForm';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Crear cuenta' };

export default async function Page() {
  if (await getUser()) redirect('/entrenar');
  return <Suspense><AuthForm mode="registro" /></Suspense>;
}
