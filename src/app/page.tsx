import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DemoButton } from '@/components/DemoButton';
import { IconChart, IconTimer, IconTrophy, Brand, Logo } from '@/components/icons';
import { getUser } from '@/lib/auth';
import styles from './landing.module.css';
import { JsonLd } from '@/components/JsonLd';
import { PublicFooter } from '@/components/PublicShell';
import { brandGraph, pageMeta } from '@/lib/seo';

export const metadata: Metadata = {
  ...pageMeta({ path: '/', title: 'IronRivals · Tu progreso en el gym: rangos, retos y liga', description: 'App gratis para apuntar tus entrenos del gimnasio: récords automáticos, rango de fuerza por músculo, retos contra tus amigos, liga semanal y tu resumen del año.' }),
  title: { absolute: 'IronRivals · Tu progreso en el gym: rangos, retos y liga' },
};

const POINTS = [32, 34, 33.5, 36, 37, 38.5, 38, 40.5, 42, 43.5, 45];

export default async function Home() {
  if (await getUser()) redirect('/entrenar');
  const max = 48, min = 28;
  const path = POINTS.map((v, i) => `${i ? 'L' : 'M'}${(i / (POINTS.length - 1)) * 300},${120 - ((v - min) / (max - min)) * 110}`).join(' ');

  return (
    <div className={styles.page}>
      <JsonLd data={brandGraph()} />
      <header className="container row between" style={{ minHeight: 72 }}>
        <span className="logo"><Logo className="logo-mark" /><Brand /></span>
        <nav className="row" style={{ gap: '0.5rem' }}>
          <Link href="/entrar" className="btn btn-ghost btn-sm">Entrar</Link>
          <Link href="/registro" className="btn btn-sm">Crear cuenta</Link>
        </nav>
      </header>

      <main>
        <section className={`container ${styles.hero}`}>
          <div className={styles.copy}>
            <p className="eyebrow">Rangos de fuerza · gratis · en español</p>
            <h1 className={styles.title}>Apunta la serie.<br /><span>Mira cómo subes.</span></h1>
            <p className={styles.lead}>
              Cada músculo tiene su rango, de Hierro a Élite. IronRivals te dice <strong>qué serie exacta te sube de rango
              y qué día lo vas a conseguir</strong>, y te compara con la gente de tu gimnasio. Gratis de verdad, sin anuncios.
            </p>
            <div className="row" style={{ marginTop: '1.6rem', alignItems: 'flex-start' }}>
              <DemoButton />
              <Link href="/registro" className="btn">Crear mi cuenta</Link>
            </div>
            <p className="dim" style={{ fontSize: '0.88rem', marginTop: '0.8rem' }}>La demo crea una cuenta temporal con 10 semanas de entrenamientos de ejemplo.</p>
          </div>

          <div className={styles.preview} aria-hidden="true">
            <div className={styles.previewHead}>
              <span>Press banca</span>
              <span className="badge">Nuevo récord</span>
            </div>
            <p className="num" style={{ fontSize: '2.6rem', lineHeight: 1 }}>72,5 <small className="muted" style={{ fontSize: '1rem' }}>kg 1RM est.</small></p>
            <svg viewBox="0 0 300 130" className={styles.spark}>
              <defs>
                <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#ff8a3d" stopOpacity=".35" />
                  <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${path} L300,130 L0,130 Z`} fill="url(#g)" />
              <path d={path} fill="none" stroke="#ff8a3d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className={styles.previewSets}>
              {[['1', '60 kg', '5'], ['2', '60 kg', '5'], ['3', '62,5 kg', '5']].map(([n, w, r]) => (
                <div key={n}><span className="dim">Serie {n}</span><span className="num">{w}</span><span className="num">× {r}</span></div>
              ))}
            </div>
          </div>
        </section>

        <section className={`container ${styles.features}`}>
          <article>
            <IconTimer />
            <h2>Sabes cuándo subes</h2>
            <p className="muted">«Con 85 kg × 8 subes a Diamante en pecho, hacia el 9 de diciembre». Tu coach calcula la serie y la fecha con tu progreso real.</p>
          </article>
          <article>
            <IconTrophy />
            <h2>El ranking de tu gym</h2>
            <p className="muted">Compite con la gente que ves cada día en la sala, por músculo o en global. Y comparte tu entreno en stories con un toque.</p>
          </article>
          <article>
            <IconChart />
            <h2>Rangos honestos</h2>
            <p className="muted">Récords automáticos, racha que respeta tus días de descanso y un 1RM estimado realista: nadie llega a Élite con 60 kg × 24.</p>
          </article>
        </section>
        <p className="container" style={{ paddingBottom: '1rem' }}>
          También hay <Link href="/retos-con-amigos">retos 1 contra 1 con tus amigos</Link>, una liga semanal y tu resumen del año. <Link href="/funciones">Ver todas las funciones →</Link>
        </p>
      </main>

      <PublicFooter />
    </div>
  );
}
