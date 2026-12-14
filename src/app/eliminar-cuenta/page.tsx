import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { Brand, Logo } from '@/components/icons';

export const metadata: Metadata = pageMeta({ path: '/eliminar-cuenta', title: 'Eliminar tu cuenta', description: 'Cómo borrar tu cuenta de IronRivals y qué datos se eliminan.' });

export default function DeleteAccountInfoPage() {
  return (
    <main className="container" style={{ padding: '2.5rem 0 4rem' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <article className="prose">
        <h1>Eliminar tu cuenta de IronRivals</h1>
        <p>IronRivals es una app de RiftPlay. Puedes borrar tu cuenta y todos tus datos cuando quieras, sin tener que pedírnoslo.</p>

        <h2>Cómo borrar tu cuenta</h2>
        <ol>
          <li>Abre IronRivals (en la app o en <Link href="/entrar">ironrivals.app</Link>) e inicia sesión.</li>
          <li>Ve a <strong>Mi cuenta</strong> (toca tu foto o inicial arriba a la derecha).</li>
          <li>Baja hasta <strong>Borrar mi cuenta</strong> y pulsa <strong>Quiero borrar mi cuenta</strong>.</li>
          <li>Escribe <strong>BORRAR</strong> para confirmar y pulsa <strong>Borrar definitivamente</strong>.</li>
        </ol>
        <p>El borrado es inmediato y no se puede deshacer.</p>

        <h2>Qué se borra</h2>
        <p>Se eliminan al momento y para siempre:</p>
        <ul>
          <li>tu cuenta: nombre, usuario, correo y contraseña cifrada;</li>
          <li>tu perfil: foto, género, fecha de nacimiento, altura e historial de peso;</li>
          <li>tus entrenamientos, series, rutinas, ejercicios propios, objetivos y récords;</li>
          <li>tus publicaciones, fotos y vídeos, comentarios, «me gusta» y valoraciones;</li>
          <li>a quién sigues y quién te sigue, tus retos, tu historial en la liga y tus avisos push.</li>
        </ul>

        <h2>Qué se conserva</h2>
        <p>Solo los mensajes que hayas enviado por el <Link href="/contacto">formulario de contacto</Link>, que dejan de estar vinculados a tu cuenta, para poder atender lo que nos pediste. No guardamos copias de tu cuenta después de borrarla.</p>

        <h2>Borrar solo algunos datos</h2>
        <p>Sin borrar la cuenta, puedes eliminar desde la app tus publicaciones, comentarios, entrenamientos y registros de peso uno a uno.</p>

        <h2>¿No puedes entrar en tu cuenta?</h2>
        <p>Recupera el acceso en <Link href="/recuperar">¿Has olvidado tu contraseña?</Link>. Si aun así no puedes, escríbenos desde el <Link href="/contacto">formulario de contacto</Link> con el correo de tu cuenta y la borraremos en un plazo máximo de 30 días.</p>

        <p className="dim">Las cuentas de demostración se borran solas a las 24 horas.</p>
        <p><Link href="/privacidad" className="btn btn-sm">Ver la política de privacidad</Link></p>
      </article>
    </main>
  );
}
