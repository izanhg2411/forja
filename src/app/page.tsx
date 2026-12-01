import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DemoButton } from '@/components/DemoButton';
import { IconChart, IconTimer, IconTrophy, Brand, Logo } from '@/components/icons';
import { getUser } from '@/lib/auth';
import styles from './landing.module.css';

const POINTS = [32, 34, 33.5, 36, 37, 38.5, 38, 40.5, 42, 43.5, 45];

export default async function Home() {
  if (await getUser()) redirect('/entrenar');
  const max = 48, min = 28;
  const path = POINTS.map((v, i) => `${i ? 'L' : 'M'}${(i / (POINTS.length - 1)) * 300},${120 - ((v - min) / (max - min)) * 110}`).join(' ');

  return (
    <div className={styles.page}>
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
            <p className="eyebrow">Registro de entrenamientos de fuerza</p>
            <h1 className={styles.title}>Apunta la serie.<br /><span>Mira cómo subes.</span></h1>
            <p className={styles.lead}>
              GymRise guarda cada serie en segundos, detecta tus récords al momento y convierte tu historial
              en gráficas de progreso por ejercicio. Sin anuncios, sin cuentas de pago.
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
            <h2>Rápido en el gimnasio</h2>
            <p className="muted">Botones grandes, «repetir serie» con un toque y temporizador de descanso. Pensada para el móvil.</p>
          </article>
          <article>
            <IconTrophy />
            <h2>Récords automáticos</h2>
            <p className="muted">Calcula tu 1RM estimado (fórmula de Epley) y marca cada serie que supera tu mejor marca.</p>
          </article>
          <article>
            <IconChart />
            <h2>Progreso visible</h2>
            <p className="muted">Gráficas por ejercicio, volumen semanal, racha de semanas y series por grupo muscular.</p>
          </article>
        </section>
      </main>

      <footer className="container dim" style={{ padding: '2.5rem 0', fontSize: '0.88rem' }}>
        Proyecto de portfolio de Izan · Next.js, PostgreSQL y Drizzle ORM ·{' '}
        <a href="https://github.com/izanhg2411/forja">Código en GitHub</a> · <Link href="/privacidad">Privacidad</Link>
      </footer>
    </div>
  );
}
