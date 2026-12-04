import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { getUser } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { kg } from '@/lib/format';
import { loadWrapped, parsePeriod } from '@/lib/wrapped';
import { WrappedShare } from '@/components/WrappedShare';

export const metadata: Metadata = { title: 'Tu resumen' };

const n = (x: number) => new Intl.NumberFormat('es-ES').format(x);

export default async function WrappedPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const user = (await getUser())!;
  const today = todayMadrid();
  const year = today.slice(0, 4);
  // opciones: este año, el pasado y los últimos 6 meses
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(+year, +today.slice(5, 7) - 1 - i, 1));
    return d.toISOString().slice(0, 7);
  });
  const options = [year, String(+year - 1), ...months].map((k) => parsePeriod(k)!);
  const p = parsePeriod(sp.p ?? '') ?? options[0];
  const w = await loadWrapped(await getDb(), user.id, p);
  const of = p.kind === 'year' ? `en ${p.label}` : `en ${p.label}`;

  return (
    <div className="stack" style={{ gap: '1.2rem' }}>
      <div>
        <p className="eyebrow">IronRivals Wrapped</p>
        <h1>Tu resumen {of}</h1>
      </div>
      <nav className="row chips-scroll" style={{ gap: '0.35rem' }} aria-label="Periodo">
        {options.map((o) => <Link key={o.key} href={`/resumen?p=${o.key}`} className={`btn btn-sm${o.key === p.key ? ' on' : ''}`} aria-current={o.key === p.key ? 'true' : undefined} scroll={false}>{o.kind === 'year' ? o.label : o.label.replace(/ \d{4}$/, '')}</Link>)}
      </nav>

      {!w.workouts ? (
        <div className="card empty"><p>No hay entrenos {of}. ¡Elige otro periodo o ponte a ello!</p><Link href="/entrenar" className="btn btn-primary">Ir a entrenar</Link></div>
      ) : (
        <>
          <div className="wrapped">
            <section className="wr-slide wr-a">
              <span className="wr-k">Has entrenado</span>
              <b className="wr-big num">{w.workouts}</b>
              <span className="wr-k">{w.workouts === 1 ? 'vez' : 'veces'} · {n(w.sets)} series · {n(w.reps)} repeticiones</span>
              {w.bestWeeks >= 2 && <span className="wr-sub">🔥 Tu mejor racha: <b>{w.bestWeeks} semanas seguidas</b></span>}
              {w.favoriteDay && <span className="wr-sub">Tu día favorito: <b>el {w.favoriteDay}</b></span>}
            </section>

            <section className="wr-slide wr-b">
              <span className="wr-k">Has levantado en total</span>
              <b className="wr-big num">{n(w.volume)} kg</b>
              <span className="wr-eq">{w.equivalence.emoji} Eso son <b>{n(w.equivalence.n)} {w.equivalence.label}</b></span>
              {w.percentile != null && <span className="wr-sub">Más que el <b>{w.percentile}%</b> de la gente de IronRivals</span>}
            </section>

            {w.prs > 0 && (
              <section className="wr-slide wr-c">
                <span className="wr-k">Récords personales</span>
                <b className="wr-big num">{w.prs}</b>
                <ul className="wr-list">
                  {w.topPrs.map((r) => <li key={r.exercise}>🏆 {r.exercise}: <b className="num">{kg(r.weight)} kg × {r.reps}</b></li>)}
                </ul>
              </section>
            )}

            {w.improvement && (
              <section className="wr-slide wr-d">
                <span className="wr-k">Donde más has mejorado</span>
                <b className="wr-big num">+{String(w.improvement.pct).replace('.', ',')}%</b>
                <span className="wr-eq">{w.improvement.exercise}</span>
                <span className="wr-sub">1RM estimado: {kg(w.improvement.from)} → <b>{kg(w.improvement.to)} kg</b></span>
              </section>
            )}

            {(w.topExercise || w.topMuscle) && (
              <section className="wr-slide wr-e">
                {w.topExercise && <><span className="wr-k">Tu ejercicio estrella</span><b className="wr-mid">{w.topExercise.name}</b><span className="wr-sub">en {w.topExercise.sessions} sesiones</span></>}
                {w.topMuscle && <><span className="wr-k" style={{ marginTop: '0.8rem' }}>Músculo más trabajado</span><b className="wr-mid">{w.topMuscle.name}</b><span className="wr-sub">{n(w.topMuscle.sets)} series</span></>}
                {w.weight && <span className="wr-sub" style={{ marginTop: '0.8rem' }}>⚖️ Peso corporal: {kg(w.weight.from)} → <b>{kg(w.weight.to)} kg</b></span>}
              </section>
            )}
          </div>
          <WrappedShare w={w} />
        </>
      )}
    </div>
  );
}
