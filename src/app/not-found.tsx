import Link from 'next/link';
import { Logo } from '@/components/icons';

export default function NotFound() {
  return (
    <main className="container empty" style={{ minHeight: '80dvh', alignContent: 'center' }}>
      <Logo className="logo-mark" />
      <h1>No encontrado</h1>
      <p>Esta página no existe o no es tuya.</p>
      <Link href="/entrenar" className="btn btn-primary">Volver a IronRivals</Link>
    </main>
  );
}
