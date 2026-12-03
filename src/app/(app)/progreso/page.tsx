import type { Metadata } from 'next';
import Link from 'next/link';
import { and, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { exercises, sets, workouts } from '@/db/schema';
import { ProgressChart } from '@/components/ProgressChart';
import { ExercisePicker } from '@/components/ExercisePicker';
import { getUser } from '@/lib/auth';
import { exerciseProgress } from '@/lib/data';
import { kg, longDate, shortDate } from '@/lib/format';
import { weightHistory } from '@/lib/body';
import { todayMadrid } from '@/lib/data';
import { WeightLog } from '@/components/WeightLog';

export const metadata: Metadata = { title: 'Progreso' };

const METRICS = { bestE1rm: '1RM estimado', topWeight: 'Peso máximo', volume: 'Volumen' } as const;
type Metric = keyof typeof METRICS;

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ e?: string; m?: string }> }) {
  const sp = await searchParams;
  const user = (await getUser())!;
  const db = await getDb();

  // solo los ejercicios que el usuario ha hecho, ordenados por número de sesiones
  const done = await db.select({ id: exercises.id, name: exercises.name, n: sql<number>`count(distinct ${workouts.id})::int` })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(and(eq(workouts.userId, user.id), sql`${sets.weight} > 0`))
    .groupBy(exercises.id, exercises.name)
    .orderBy(sql`count(distinct ${workouts.id}) desc`, sql`max(${sets.weight}) desc`, exercises.name);
  const weightCard = <WeightLog initial={await weightHistory(db, user.id)} today={todayMadrid()} />;

  if (!done.length) {
    return (
      <div className="stack" style={{ gap: '1.5rem' }}>
        <h1>Progreso</h1>
        <div className="card empty"><p>Cuando registres series con peso, aquí verás cómo evoluciona cada ejercicio.</p>
          <Link href="/entrenar" className="btn btn-primary">Ir a entrenar</Link></div>
        {weightCard}
      </div>
    );
  }

  const selected = done.find((d) => d.id === Number(sp.e)) ?? done[0];
  const metric: Metric = sp.m && sp.m in METRICS ? (sp.m as Metric) : 'bestE1rm';
  const prog = await exerciseProgress(db, user.id, selected.id);
  const first = prog.points[0], lastP = prog.points.at(-1)!;
  const change = first ? lastP.bestE1rm - first.bestE1rm : 0;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row between">
        <h1>Progreso</h1>
        <span className="row" style={{ gap: '0.4rem' }}><Link href="/coach" className="btn btn-sm">🎯 Tu coach</Link><Link href="/resumen" className="btn btn-sm">🎁 Tu resumen</Link></span>
        <ExercisePicker options={done.map((d) => ({ id: d.id, name: d.name, sessions: d.n }))} selected={selected.id} metric={metric} />
      </div>

      <section className="stats" aria-label={`Resumen de ${selected.name}`}>
        <div className="stat"><div className="value num">{prog.best ? kg(prog.best.e1rm) : '—'}</div><div className="label">mejor 1RM estimado (kg)</div></div>
        <div className="stat"><div className="value num">{prog.best ? `${kg(prog.best.weight)}×${prog.best.reps}` : '—'}</div><div className="label">serie del récord{prog.best && <> · {longDate(prog.best.date)}</>}</div></div>
        <div className="stat"><div className="value num" style={{ color: change > 0 ? 'var(--good)' : undefined }}>{change > 0 ? '+' : ''}{kg(Math.round(change * 10) / 10)}</div><div className="label">kg de cambio desde el inicio</div></div>
        <div className="stat"><div className="value num">{prog.recordCount}</div><div className="label">récords en {prog.sessionCount} sesiones</div></div>
      </section>

      <section className="card stack">
        <div className="row between">
          <h2>{selected.name}</h2>
          <nav className="row" style={{ gap: '0.35rem' }} aria-label="Métrica">
            {(Object.keys(METRICS) as Metric[]).map((m) => (
              <Link key={m} href={`/progreso?e=${selected.id}&m=${m}`} className={`btn btn-sm ${m === metric ? 'btn-primary' : 'btn-ghost'}`}
                aria-current={m === metric ? 'true' : undefined} scroll={false}>{METRICS[m]}</Link>
            ))}
          </nav>
        </div>
        <ProgressChart points={prog.points} metric={metric} />
        <p className="dim" style={{ fontSize: '0.85rem' }}>
          1RM estimado con la fórmula de Epley: peso × (1 + reps / 30), contando como máximo 12 repeticiones. Es una estimación, no una prueba de máximo.
        </p>
      </section>

      {weightCard}

      <section className="card">
        <h2 style={{ marginBottom: '0.6rem' }}>Sesiones</h2>
        <table className="set-table">
          <thead><tr><th>Fecha</th><th>Peso máx.</th><th>1RM est.</th><th>Volumen</th></tr></thead>
          <tbody>
            {[...prog.points].reverse().map((p) => (
              <tr key={p.date}><td style={{ whiteSpace: 'nowrap' }}>{shortDate(p.date)}</td><td className="num">{kg(p.topWeight)} kg</td><td className="num">{kg(p.bestE1rm)}</td><td className="num">{kg(p.volume)} kg</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
