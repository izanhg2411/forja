import type { Metadata } from 'next';
import { eq } from 'drizzle-orm';
import Link from 'next/link';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { ContactForm } from '@/components/ContactForm';
import { Brand, Logo } from '@/components/icons';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Contacto' };

export default async function ContactPage() {
  const me = await getUser();
  const email = me && !me.isDemo ? (await (await getDb()).select({ email: users.email }).from(users).where(eq(users.id, me.id)).limit(1))[0]?.email : '';
  return (
    <main className="container stack" style={{ padding: '2.5rem 0 4rem', gap: '1.2rem', maxWidth: 680 }}>
      <Link href={me ? '/entrenar' : '/'} className="logo"><Logo className="logo-mark" /><Brand /></Link>
      <div>
        <h1>Contacto</h1>
        <p className="muted" style={{ marginTop: '0.4rem' }}>¿Tienes una duda, algo no funciona o se te ocurre una mejora? Escríbeme y te respondo por correo.</p>
      </div>
      <ContactForm name={me && !me.isDemo ? me.name : ''} email={email ?? ''} />
      <p className="dim" style={{ fontSize: '0.85rem' }}><Link href="/privacidad">Privacidad</Link>{me && <> · <Link href="/entrenar">Volver a la app</Link></>}</p>
    </main>
  );
}
