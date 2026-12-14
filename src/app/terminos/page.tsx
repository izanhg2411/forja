import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { Brand, Logo } from '@/components/icons';

export const metadata: Metadata = pageMeta({ path: '/terminos', title: 'Condiciones de uso', description: 'Condiciones de uso de IronRivals, la app gratuita para registrar entrenamientos de gimnasio y competir con amigos.' });

export default function TermsPage() {
  return (
    <main className="container" style={{ padding: '2.5rem 0 4rem' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <article className="prose">
        <h1>Condiciones de uso</h1>
        <p>IronRivals es una app gratuita para registrar entrenamientos de fuerza, ver tu progreso y competir con amigos, creada y gestionada por Izan Hernández García. Al crear una cuenta aceptas estas condiciones.</p>
        <h2>Tu cuenta</h2>
        <ul>
          <li>Necesitas tener al menos <strong>14 años</strong> para crear una cuenta (16 para publicar fotos y vídeos).</li>
          <li>Eres responsable de lo que haces con tu cuenta. Usa una contraseña que no uses en otros sitios.</li>
          <li>Puedes borrar tu cuenta y todos tus datos cuando quieras desde <strong>Mi cuenta</strong>.</li>
        </ul>
        <h2>Convivencia</h2>
        <ul>
          <li>Nada de insultos, acoso, contenido sexual, violento o que no sea tuyo. Tampoco datos falsos para hacer trampas en retos, rankings o la liga.</li>
          <li>Cualquiera puede reportar una publicación o un usuario. Lo que incumpla estas normas se borra, y la cuenta puede bloquearse.</li>
        </ul>
        <h2>Salud</h2>
        <p>Los rangos, el coach, las rutinas y las predicciones son <strong>orientativos</strong> y se calculan con fórmulas a partir de lo que apuntas. No sustituyen a un entrenador ni a un profesional sanitario. Entrena con técnica, calienta y, si tienes alguna lesión o problema de salud, consulta a un médico.</p>
        <h2>El servicio</h2>
        <p>IronRivals se ofrece tal cual, sin garantía de que esté siempre disponible. Puede cambiar o mejorar con el tiempo. Exporta tus entrenamientos cuando quieras desde Mi cuenta para tener una copia.</p>
        <h2>Datos personales</h2>
        <p>Cómo se tratan tus datos está en la <Link href="/privacidad">política de privacidad</Link>.</p>
        <h2>Contacto</h2>
        <p>Para cualquier duda o problema, escribe desde el <Link href="/contacto">formulario de contacto</Link>.</p>
        <p className="dim">Última actualización: diciembre de 2026.</p>
      </article>
    </main>
  );
}
