import type { Metadata } from 'next';
import { RecoverForm } from '@/components/RecoverForm';

export const metadata: Metadata = { title: 'Recuperar cuenta', robots: { index: false } };

export default function Page() {
  return <RecoverForm />;
}
