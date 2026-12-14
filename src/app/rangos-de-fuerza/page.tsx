import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { PublicShell } from '@/components/PublicShell';
import { E1RM_MAX_REPS } from '@/lib/calc';
import { absolute, pageMeta } from '@/lib/seo';
import { RANKS } from '@/lib/strength';

export const metadata: Metadata = pageMeta({
  path: '/rangos-de-fuerza',
  title: 'Rangos de fuerza por músculo: de Hierro a Élite',
  description: 'Cómo calcula IronRivals tu rango de fuerza en cada músculo con tu 1RM estimado y tu peso corporal, qué rangos hay y cómo saber qué serie te sube al siguiente.',
});

export default function RanksInfoPage() {
  return (
    <PublicShell>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Rangos de fuerza por músculo', url: absolute('/rangos-de-fuerza'), inLanguage: 'es', about: { '@id': absolute('/#app') }, isPartOf: { '@id': absolute('/#website') } }} />
      <article className="prose">
        <h1>Rangos de fuerza por músculo</h1>
        <p>En IronRivals cada músculo tiene su propio rango. Así ves de un vistazo qué tienes fuerte, qué se te queda atrás y cómo te comparas con tus amigos, aunque no peséis lo mismo.</p>

        <h2>Los {RANKS.length} rangos</h2>
        <p>{RANKS.map((r) => r.label).join(' → ')}. Élite queda para marcas excepcionales de verdad.</p>

        <h2>Cómo se calcula</h2>
        <ol>
          <li><strong>1RM estimado:</strong> de cada serie se estima el peso máximo que podrías levantar una vez. Las repeticiones cuentan hasta {E1RM_MAX_REPS}; a partir de ahí no suben más la estimación.</li>
          <li><strong>Relativo a tu peso:</strong> ese 1RM se divide por tu peso corporal (si no lo has apuntado, se usa uno aproximado) y se compara con una referencia para cada ejercicio (no es lo mismo un press banca que unas elevaciones laterales).</li>
          <li><strong>Ajuste por género:</strong> si lo indicas, la referencia se ajusta; si no, se usa un punto intermedio.</li>
          <li><strong>Tu mejor marca por músculo:</strong> el rango de cada músculo sale de tu mejor ejercicio de ese grupo, y puedes elegir qué marca quieres que lo represente.</li>
        </ol>
        <p>Con al menos tres músculos con rango, tienes también un rango global.</p>

        <h2>Saber qué te falta</h2>
        <p>El coach de IronRivals te dice qué serie exacta te sube al siguiente rango (por ejemplo, «12 kg × 12 en elevaciones laterales») y hacia qué fecha llegarías si sigues progresando a tu ritmo de las últimas semanas. Es una estimación: si te estancas, la fecha se mueve.</p>

        <h2>Compararte con otros</h2>
        <p>Los rangos se usan en el ranking de tu gimnasio y se ven en tu perfil. Si quieres competir directamente con alguien, mira <Link href="/retos-con-amigos">cómo funcionan los retos con amigos</Link>.</p>

        <p><Link href="/registro">Crea tu cuenta gratis</Link> para ver tus rangos, o vuelve a <Link href="/funciones">todas las funciones</Link>.</p>
      </article>
    </PublicShell>
  );
}
