import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteAccount } from '@/components/DeleteAccount';
import { ImportExport } from '@/components/ImportExport';
import { LogoutButton } from '@/components/LogoutButton';
import { NotificationSettings } from '@/components/NotificationSettings';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Mi cuenta' };

export default async function AccountPage() {
  const user = (await getUser())!;
  return (
    <div className="stack" style={{ gap: '1.5rem', maxWidth: 640, width: '100%', marginInline: 'auto' }}>
      <h1>Mi cuenta</h1>
      <section className="card stack" style={{ gap: '0.4rem' }}>
        <p><span className="muted">Nombre:</span> {user.name}</p>
        <p><span className="muted">Correo:</span> {user.email}</p>
        {user.isAdmin && <p><span className="badge">Administrador</span></p>}
        <p style={{ marginTop: '0.4rem' }}><Link href="/ejercicios">Catálogo de ejercicios</Link> · <Link href="/social">Social</Link> · <Link href={`/u/${user.id}`}>Mi perfil</Link></p>
        <p className="dim" style={{ fontSize: '0.9rem', marginTop: '0.4rem' }}>Cómo se usan tus datos: <Link href="/privacidad">política de privacidad</Link> · <Link href="/terminos">condiciones de uso</Link>.</p>
        <LogoutButton />
      </section>
      <NotificationSettings isDemo={user.isDemo} />
      <ImportExport />
      <section className="card stack" style={{ gap: '0.5rem' }}>
        <h2>¿Dudas o problemas?</h2>
        <p className="muted">Si algo no funciona o tienes una idea, escríbeme y te respondo por correo.</p>
        <Link href="/contacto" className="btn btn-sm" style={{ width: 'fit-content' }}>✉️ Contactar</Link>
      </section>
      {!user.isDemo && <DeleteAccount />}
      {user.isDemo && <p className="muted">Esta es una cuenta de demostración: se borra sola a las 24 horas.</p>}
    </div>
  );
}
