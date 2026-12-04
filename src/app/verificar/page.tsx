import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { Brand, Logo } from '@/components/icons';
import { verifyEmail } from '@/lib/account-mail';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Confirmar correo', robots: { index: false } };

/** El enlace del correo de bienvenida llega aquí. */
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const ok = token ? await verifyEmail(await getDb(), token) : false;
  const user = await getUser();
  return (
    <main className="container" style={{ maxWidth: 440, padding: '3rem 0' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <div className="card stack" style={{ padding: '1.6rem' }}>
        <h1 style={{ fontSize: '2rem' }}>{ok ? '✅ Correo confirmado' : 'Enlace no válido'}</h1>
        <p className="muted">{ok ? '¡Listo! Ya puedes recuperar tu cuenta con este correo si algún día olvidas la contraseña.' : 'Este enlace ya se usó o ha caducado. Si tu correo sigue sin confirmar, pide otro desde la app (Entrenar → Confirma tu correo).'}</p>
        <Link href={user ? '/entrenar' : '/entrar'} className="btn btn-primary" style={{ width: 'fit-content' }}>{user ? 'Ir a entrenar' : 'Entrar'}</Link>
      </div>
    </main>
  );
}
