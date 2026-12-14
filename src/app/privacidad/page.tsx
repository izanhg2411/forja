import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { Brand, Logo } from '@/components/icons';

export const metadata: Metadata = pageMeta({ path: '/privacidad', title: 'Privacidad', description: 'Qué datos guarda IronRivals, para qué los usa y cómo puedes borrarlos.' });

export default function PrivacyPage() {
  return (
    <main className="container" style={{ padding: '2.5rem 0 4rem' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <article className="prose">
        <h1>Privacidad</h1>
        <p>IronRivals es una app creada y gestionada por Izan Hernández García, responsable de los datos. Esta página explica qué datos guarda y para qué.</p>
        <h2>Qué datos se guardan</h2>
        <ul>
          <li>Tu <strong>nombre</strong> y tu <strong>correo</strong>, para identificar tu cuenta.</li>
          <li>Tu <strong>contraseña cifrada</strong> con bcrypt. Nadie puede leerla, tampoco el administrador.</li>
          <li>Lo que registras: entrenamientos, series, notas, rutina y ejercicios propios.</li>
          <li>Las <strong>publicaciones</strong> que subes (fotos, vídeos y texto), tus comentarios, «me gusta», notas y reportes, y a quién has bloqueado.</li>
          <li>Si escribes por el <strong>formulario de contacto</strong>: tu nombre, tu correo y tu mensaje, solo para responderte.</li>
          <li>Si activas los <strong>avisos</strong>: la dirección de avisos que da tu navegador (Apple, Google o Mozilla los entregan) y qué tipos de aviso quieres. El texto de cada aviso solo dice cosas como «Ana te ha retado». Puedes desactivarlos cuando quieras en Mi cuenta.</li>
          <li>Si confirmas tu correo o pides cambiar la contraseña: un enlace de un solo uso que caduca (se guarda cifrado).</li>
          <li>Una <strong>cookie de sesión</strong> técnica para mantenerte conectado. No hay cookies de publicidad ni de seguimiento.</li>
        </ul>
        <h2>Para qué y quién los ve</h2>
        <p><strong>Perfil y seguidores:</strong> otros usuarios pueden encontrarte buscando tu nombre (nunca por tu correo, que no se muestra) y ver tu nombre y tu número de seguidores. Si tu cuenta es <strong>pública</strong>, cualquiera con cuenta puede ver tu perfil: entrenamientos (pesos, series, repeticiones y descansos), rutina, racha, días entrenados, si estás conectado y el dibujo de tu cuerpo con los rangos. Si es <strong>privada</strong>, solo lo ven las personas que aceptas como seguidores. Puedes cambiarlo cuando quieras en «Editar perfil».</p>
        <p><strong>Publicaciones:</strong> las ven las mismas personas que pueden ver tu perfil (todo el mundo con cuenta si es pública; solo tus seguidores si es privada), y aparecen en «Descubrir» si tu cuenta es pública. Las fotos y vídeos se guardan en un almacenamiento con direcciones largas y aleatorias que la app solo muestra a quien tiene permiso; si alguien copia esa dirección, podría compartirla fuera. Para publicar hay que tener 16 años o más. Puedes borrar tus publicaciones y comentarios cuando quieras, y reportar o bloquear a otros usuarios. El administrador revisa los reportes y puede retirar contenido.</p>
        <p><strong>Datos corporales:</strong> tu género, fecha de nacimiento, altura e historial de peso se usan para dibujar tu cuerpo y calcular los rangos. Tu edad, altura y peso solo se muestran a otros si activas «Mostrar edad, altura y peso».</p>
        <p>Los datos solo se usan para que la app funcione. No se venden ni se comparten con nadie. El administrador de la app puede ver la lista de usuarios (nombre, correo y fecha de registro) y sus entrenamientos, para mantener el servicio y ver cómo se usa.</p>
        <p><strong>Administración:</strong> para dar soporte o moderar (por ejemplo, corregir una rutina o un entrenamiento, o retirar contenido inapropiado), el administrador puede entrar en una cuenta o borrarla. Solo lo hace cuando hace falta.</p>
        <h2>Dónde se guardan</h2>
        <p>La app se aloja en Vercel, la base de datos en Neon (PostgreSQL) y las fotos y vídeos de las publicaciones en Vercel Blob. Los correos de la cuenta (bienvenida, confirmar correo y cambiar contraseña) se envían con Resend. Todos actúan como proveedores de infraestructura. No se mandan correos de publicidad.</p>
        <h2>Tus derechos</h2>
        <p>Puedes borrar tu cuenta y todos tus datos en cualquier momento desde <strong>Mi cuenta</strong> (<Link href="/eliminar-cuenta">cómo hacerlo y qué se borra</Link>). Para cualquier otra petición, escribe a través del <Link href="/contacto">formulario de contacto</Link>.</p>
        <p className="dim">Las cuentas de demostración se borran automáticamente a las 24 horas.</p>
        <p><Link href="/" className="btn btn-sm">Volver a IronRivals</Link></p>
      </article>
    </main>
  );
}
