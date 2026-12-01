import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand, Logo } from '@/components/icons';

export const metadata: Metadata = { title: 'Privacidad' };

export default function PrivacyPage() {
  return (
    <main className="container" style={{ padding: '2.5rem 0 4rem' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <article className="prose">
        <h1>Privacidad</h1>
        <p>GymRise es un proyecto personal y de portfolio de Izan Hernández García, estudiante de Desarrollo de Aplicaciones Web. Esta página explica qué datos guarda y para qué.</p>
        <h2>Qué datos se guardan</h2>
        <ul>
          <li>Tu <strong>nombre</strong> y tu <strong>correo</strong>, para identificar tu cuenta.</li>
          <li>Tu <strong>contraseña cifrada</strong> con bcrypt. Nadie puede leerla, tampoco el administrador.</li>
          <li>Lo que registras: entrenamientos, series, notas, rutina y ejercicios propios.</li>
          <li>Una <strong>cookie de sesión</strong> técnica para mantenerte conectado. No hay cookies de publicidad ni de seguimiento.</li>
        </ul>
        <h2>Para qué y quién los ve</h2>
        <p><strong>Perfil y seguidores:</strong> otros usuarios pueden encontrarte buscando tu nombre (nunca por tu correo, que no se muestra) y ver tu nombre y tu número de seguidores. Si tu cuenta es <strong>pública</strong>, cualquiera con cuenta puede ver tu perfil: entrenamientos (pesos, series, repeticiones y descansos), rutina, racha, días entrenados, si estás conectado y el dibujo de tu cuerpo con los rangos. Si es <strong>privada</strong>, solo lo ven las personas que aceptas como seguidores. Puedes cambiarlo cuando quieras en «Editar perfil».</p>
        <p><strong>Datos corporales:</strong> tu género, fecha de nacimiento, altura e historial de peso se usan para dibujar tu cuerpo y calcular los rangos. Tu edad, altura y peso solo se muestran a otros si activas «Mostrar edad, altura y peso».</p>
        <p>Los datos solo se usan para que la app funcione. No se venden ni se comparten con nadie. El administrador de la app puede ver la lista de usuarios (nombre, correo y fecha de registro) y sus entrenamientos, para mantener el servicio y ver cómo se usa.</p>
        <p><strong>Administración:</strong> para dar soporte o moderar (por ejemplo, corregir una rutina o un entrenamiento, o retirar contenido inapropiado), el administrador puede entrar en una cuenta o borrarla. Solo lo hace cuando hace falta.</p>
        <h2>Dónde se guardan</h2>
        <p>La app se aloja en Vercel y la base de datos en Neon (PostgreSQL), servicios que actúan como proveedores de infraestructura.</p>
        <h2>Tus derechos</h2>
        <p>Puedes borrar tu cuenta y todos tus datos en cualquier momento desde <strong>Mi cuenta</strong>. Para cualquier otra petición, escribe a través del <a href="https://izanhg2411.github.io/portfolio/contacto.html">formulario de contacto</a>.</p>
        <p className="dim">Las cuentas de demostración se borran automáticamente a las 24 horas.</p>
        <p><Link href="/" className="btn btn-sm">Volver a GymRise</Link></p>
      </article>
    </main>
  );
}
