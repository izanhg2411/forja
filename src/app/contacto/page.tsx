import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { eq } from 'drizzle-orm';
import Link from 'next/link';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { ContactForm } from '@/components/ContactForm';
import { Brand, Logo } from '@/components/icons';
import { getUser } from '@/lib/auth';
import { contactChannels } from '@/lib/channels';

export const metadata: Metadata = pageMeta({ path: '/contacto', title: 'Contacto', description: 'Escribe al equipo de IronRivals para dudas, sugerencias o problemas con tu cuenta.' });

export default async function ContactPage() {
  const me = await getUser();
  const email = me && !me.isDemo ? (await (await getDb()).select({ email: users.email }).from(users).where(eq(users.id, me.id)).limit(1))[0]?.email : '';
  const ch = contactChannels();
  return (
    <main className="container stack" style={{ padding: '2.5rem 0 4rem', gap: '1.2rem', maxWidth: 680 }}>
      <Link href={me ? '/entrenar' : '/'} className="logo"><Logo className="logo-mark" /><Brand /></Link>
      <div>
        <h1>Contacto</h1>
        <p className="muted" style={{ marginTop: '0.4rem' }}>¿Tienes una duda, algo no funciona o se te ocurre una mejora? Escríbeme y te respondo por correo.</p>
      </div>
      {(ch.email || ch.phone) && (
        <section className="card stack" style={{ gap: '0.5rem' }} aria-label="Otras formas de contacto">
          <strong>¿Prefieres hablar directamente?</strong>
          <div className="row" style={{ gap: '0.5rem' }}>
            {ch.phone && <a className="btn btn-sm" href={`https://wa.me/${ch.phone.replace('+', '')}`} target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>}
            {ch.phone && <a className="btn btn-sm" href={`tel:${ch.phone}`}>📞 Llamar</a>}
            {ch.email && <a className="btn btn-sm" href={`mailto:${ch.email}?subject=${encodeURIComponent('IronRivals')}`}>✉️ {ch.email}</a>}
          </div>
        </section>
      )}
      <ContactForm name={me && !me.isDemo ? me.name : ''} email={email ?? ''} />
      <p className="dim" style={{ fontSize: '0.85rem' }}><Link href="/privacidad">Privacidad</Link> · <Link href="/terminos">Condiciones</Link>{me && <> · <Link href="/entrenar">Volver a la app</Link></>}</p>
    </main>
  );
}
