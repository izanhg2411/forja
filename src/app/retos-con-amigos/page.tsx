import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PublicShell } from '@/components/PublicShell';
import { CHALLENGE_WEEKS } from '@/lib/challenges';
import { DIVISIONS, RULES } from '@/lib/league';
import { absolute, pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  path: '/retos-con-amigos',
  title: 'Cómo competir con tus amigos en el gimnasio',
  description: 'Retos 1 contra 1, liga semanal y ranking de tu gimnasio: cómo funciona la competición entre amigos en IronRivals y por qué es justa aunque levantéis pesos distintos.',
});

const weeks = CHALLENGE_WEEKS.join(', ').replace(/, (\d+)$/, ' u $1');

export default function ChallengesInfoPage() {
  return (
    <PublicShell>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Cómo competir con tus amigos en el gimnasio', url: absolute('/retos-con-amigos'), inLanguage: 'es', about: { '@id': absolute('/#app') }, isPartOf: { '@id': absolute('/#website') } }} />
      <article className="prose">
        <h1>Cómo competir con tus amigos en el gimnasio</h1>
        <p>Comparar kilos a secas no es justo: quien pesa más o lleva años entrenando siempre gana. IronRivals tiene tres formas de competir pensadas para que cuente tu progreso y tu constancia, no solo cuánto levantas.</p>

        <h2>Retos 1 contra 1</h2>
        <ol>
          <li>Sigue a tu amigo en IronRivals y entra en <strong>Social → Retos</strong>.</li>
          <li>Elige un ejercicio (por ejemplo, press banca o sentadilla) y una duración de {weeks} semanas.</li>
          <li>Cuando acepta, el reto empieza ese día y se guarda el récord de cada uno en ese ejercicio.</li>
          <li>Gana quien más mejore su 1RM estimado <strong>en porcentaje</strong> respecto a su récord al empezar.</li>
        </ol>
        <p>Como se compara la mejora y no el peso, alguien que levanta 60 kg puede ganar a alguien que levanta 120 kg si progresa más.</p>

        <h2>Liga semanal</h2>
        <p>Cada semana, de lunes a domingo, compites con otros usuarios de tu división. Los puntos salen de tu constancia:</p>
        <ul>
          <li>{RULES.perDay} puntos por cada día que entrenas;</li>
          <li>{RULES.perPr} puntos por cada récord personal, hasta {RULES.maxPrs} por semana;</li>
          <li>{RULES.bonus} puntos extra si entrenas {RULES.bonusDays} días o más.</li>
        </ul>
        <p>Hay {DIVISIONS.length} divisiones: {DIVISIONS.map((d) => d.name).join(', ')}. Con 6 o más personas en la división, los 3 primeros suben y los 3 últimos bajan; con menos, sube el primero. Para subir hay que sumar algún punto, y quien termina la semana con 0 puntos baja (salvo en Bronce, que es la primera). Unirte a la liga es opcional.</p>

        <h2>Ranking de tu gimnasio</h2>
        <p>Si indicas tu gimnasio en el perfil, ves la clasificación de la gente que entrena allí, en global o por músculo, usando el <Link href="/rangos-de-fuerza">rango de fuerza</Link> de cada uno. Aparecen las cuentas públicas de tu gimnasio y las privadas que sigues.</p>

        <h2>Lo que no cuenta</h2>
        <p>Las series con muchas repeticiones no inflan el 1RM estimado (a partir de 12 repeticiones cuentan como 12), así que nadie llega a lo más alto con series larguísimas de poco peso.</p>

        <p>¿Quieres probarlo? <Link href="/registro">Crea tu cuenta gratis</Link> y reta a un amigo, o mira primero <Link href="/funciones">todas las funciones</Link>.</p>
      </article>
    </PublicShell>
  );
}
