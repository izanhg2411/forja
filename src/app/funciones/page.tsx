import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PublicShell } from '@/components/PublicShell';
import { absolute, pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  path: '/funciones',
  title: 'Funciones: registro de entrenos, rangos de fuerza y retos',
  description: 'Todo lo que hace IronRivals: apuntar entrenos y rutinas, récords automáticos, rango de fuerza por músculo, coach, retos con amigos, liga semanal, ranking de tu gimnasio y resumen del año.',
});

export default function FeaturesPage() {
  return (
    <PublicShell>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Funciones de IronRivals', url: absolute('/funciones'), inLanguage: 'es', about: { '@id': absolute('/#app') }, isPartOf: { '@id': absolute('/#website') } }} />
      <article className="prose">
        <h1>Qué puedes hacer con IronRivals</h1>
        <p>IronRivals es una app web gratuita, en español y sin anuncios, para quien entrena con pesas en el gimnasio. Sirve para dos cosas: llevar un registro serio de tus entrenamientos y competir de forma justa con tus amigos.</p>

        <h2>Apuntar tus entrenamientos</h2>
        <ul>
          <li><strong>Rutina semanal:</strong> guardas qué ejercicios haces cada día y la app te enseña cada día lo que toca, con un objetivo de peso y repeticiones para cada ejercicio.</li>
          <li><strong>Series en segundos:</strong> peso, repeticiones y, si quieres, RPE. Puedes duplicar una serie con un toque.</li>
          <li><strong>Récords automáticos:</strong> cada serie calcula su 1RM estimado y marca los récords personales sin que hagas nada.</li>
          <li><strong>Valoración al terminar:</strong> cada entrenamiento recibe una nota del 1 al 10 comparándolo con lo que hiciste la última vez, teniendo en cuenta el cansancio por el orden de los ejercicios.</li>
          <li><strong>Importar tu historial:</strong> desde un archivo CSV o pegando tus notas del móvil.</li>
        </ul>

        <h2>Ver tu progreso</h2>
        <ul>
          <li><strong>Gráficas por ejercicio:</strong> 1RM estimado, peso máximo y volumen a lo largo del tiempo.</li>
          <li><strong><Link href="/rangos-de-fuerza">Rango de fuerza por músculo</Link>:</strong> de Hierro a Élite, según tus mejores series y tu peso corporal.</li>
          <li><strong>Coach:</strong> te dice qué serie exacta te sube al siguiente rango y hacia qué fecha llegarías a tu ritmo actual.</li>
          <li><strong>Calendario y racha:</strong> la racha respeta tus días de descanso; si fallas un día de entreno, puedes recuperarlo en un día de descanso.</li>
          <li><strong>Resumen mensual y anual:</strong> kilos levantados, récords y días entrenados, listo para compartir.</li>
        </ul>

        <h2>Competir con tus amigos</h2>
        <ul>
          <li><strong><Link href="/retos-con-amigos">Retos 1 contra 1</Link>:</strong> eliges amigo, ejercicio y duración; gana quien más mejora en porcentaje, así que es justo aunque levantéis pesos distintos.</li>
          <li><strong>Liga semanal:</strong> sumas puntos por días entrenados y récords, y subes o bajas de división cada semana.</li>
          <li><strong>Ranking de tu gimnasio:</strong> compárate por músculo o en global con la gente de tu mismo gimnasio.</li>
          <li><strong>Perfil y publicaciones:</strong> sigue a tus amigos, publica tus entrenos, fotos de progreso o vídeos de técnica, y elige qué marca destacar en cada músculo.</li>
        </ul>

        <h2>Privacidad</h2>
        <p>Tu cuenta puede ser privada: entonces solo te ven quienes aceptas. No hay anuncios y puedes <Link href="/eliminar-cuenta">borrar tu cuenta</Link> y todos tus datos cuando quieras. Más detalles en la <Link href="/privacidad">política de privacidad</Link>.</p>

        <h2>Pruébalo</h2>
        <p>Puedes <Link href="/registro">crear una cuenta gratis</Link> o entrar en la <Link href="/entrar">demo</Link>, que crea una cuenta temporal con semanas de entrenamientos de ejemplo.</p>
      </article>
    </PublicShell>
  );
}
