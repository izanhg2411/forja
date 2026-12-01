import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { StartRoutineDay } from '@/components/StartRoutineDay';
import { StartWorkout } from '@/components/StartWorkout';
import { WorkoutList } from '@/components/WorkoutList';
import { getUser } from '@/lib/auth';
import { dashboard, listWorkouts, todayMadrid } from '@/lib/data';
import { bigKg, dayMonth } from '@/lib/format';
import { getRoutine, weekdayOf } from '@/lib/routine';
import { goalsFor, goalText } from '@/lib/goals';
import { userStreak } from '@/lib/social';
import { StreakBadge, streakMessage } from '@/components/StreakBadge';

export const metadata: Metadata = { title: 'Entrenar' };

export default async function TrainPage() {
  const user = (await getUser())!;
  const db = await getDb();
  const today = todayMadrid();
  const [stats, recent, routine, streak] = await Promise.all([dashboard(db, user.id, today), listWorkouts(db, user.id, 4), getRoutine(db, user.id), userStreak(db, user.id, today)]);
  const wd = weekdayOf(today);
  const plan = routine?.days.find((d) => d.weekday === wd) ?? null;
  const next = routine && [1, 2, 3, 4, 5, 6].map((k) => routine.days.find((d) => d.weekday === ((wd - 1 + k) % 7) + 1)).find((d) => d && d.items.length);
  const todays = recent.find((w) => w.date === today);
  const goals = plan?.items.length ? await goalsFor(db, user.id, plan.items, today, todays?.id) : [];
  const maxWeek = Math.max(3, ...stats.weeks.map((w) => w.count));
  const maxMuscle = Math.max(1, ...stats.muscles.map((m) => m.sets));

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row between">
        <div>
          <p className="eyebrow">Hola, {user.name.split(' ')[0]}</p>
          <h1>{todays ? 'Sigue donde lo dejaste' : stats.totalWorkouts ? '¿Qué toca hoy?' : 'Tu primer entrenamiento'}</h1>
        </div>
        {todays
          ? <Link href={`/entrenar/${todays.id}`} className="btn btn-primary">Continuar el de hoy</Link>
          : plan?.items.length ? <StartRoutineDay weekday={wd} today={today} /> : <StartWorkout today={today} />}
      </div>

      {(streak.status === 'at_risk' || streak.status === 'train_today' || streak.status === 'no_routine') && (
        <p className="card" role="status" style={{ borderColor: streak.status === 'at_risk' ? 'var(--bad)' : 'var(--accent)', color: streak.status === 'at_risk' ? 'var(--bad)' : 'var(--text)', padding: '0.8rem 1rem' }}>
          {streak.status === 'at_risk' ? '🔥 ' : ''}{streakMessage(streak, true, today)}
        </p>
      )}

      <section className="card stack" style={{ gap: '0.7rem' }} aria-labelledby="hoy-toca">
        <div className="row between">
          <h2 id="hoy-toca">{plan?.items.length ? <>Objetivos de hoy: <span style={{ color: 'var(--accent)' }}>{plan.title || plan.label}</span></> : routine ? 'Hoy descansas' : 'Tu rutina'}</h2>
          <Link href="/rutina" className="btn btn-ghost btn-sm">{routine ? 'Editar rutina' : 'Crear rutina'}</Link>
        </div>
        {plan?.items.length ? (
          <>
            <ol className="plan-list" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
              {plan.items.map((it) => {
                const g = goals.find((x) => x.exerciseId === it.exerciseId);
                return (
                  <li key={it.id} className="plan-item" style={{ gridTemplateColumns: '1fr' }}>
                    <span>{it.name} <span className="num muted" style={{ fontSize: '0.85rem' }}>· {it.sets}×{it.reps}</span></span>
                    {g && <span className="meta" style={{ color: g.suggestion?.reason === 'subir' ? 'var(--accent)' : undefined }}>{g.suggestion?.reason === 'subir' ? '⬆ ' : '🎯 '}{goalText(g)}</span>}
                  </li>
                );
              })}
            </ol>
          </>
        ) : routine ? (
          <p className="muted">{next ? <>Lo siguiente es el <strong>{next.label.toLowerCase()}</strong>: {next.title || 'entrenamiento'} ({next.items.length} ejercicios). </> : 'Tu rutina aún no tiene ejercicios. '}
            Si hoy quieres entrenar igualmente, empieza un entrenamiento libre.</p>
        ) : (
          <p className="muted">Guarda tu semana fija (qué ejercicios haces cada día) y la app te dirá cada día lo que toca.</p>
        )}
      </section>

      <section className="stats" aria-label="Resumen">
        <div className="stat"><div className="value"><StreakBadge s={streak} /></div><div className="label">racha · mejor {streak.best} {streak.best === 1 ? 'día' : 'días'}</div></div>
        <div className="stat"><div className="value num">{stats.last28Workouts}</div><div className="label">entrenamientos en 28 días</div></div>
        <div className="stat"><div className="value num">{bigKg(stats.last28Volume)}</div><div className="label">volumen en 28 días</div></div>
        <div className="stat"><div className="value num">{stats.totalWorkouts}</div><div className="label">entrenamientos en total</div></div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <section className="card stack">
          <h2>Últimas 8 semanas</h2>
          <svg viewBox="0 0 480 170" className="chart" role="img"
            aria-label={`Entrenamientos por semana: ${stats.weeks.map((w) => w.count).join(', ')}`}>
            {stats.weeks.map((w, i) => {
              const h = (w.count / maxWeek) * 110;
              const { day, month } = dayMonth(w.start);
              const cx = i * 60 + 30;
              return (
                <g key={w.start}>
                  <rect x={cx - 17} y={140 - h} width="34" height={Math.max(h, 3)} rx="7"
                    fill={i === 7 ? '#ff8a3d' : w.count ? '#5b4a3e' : '#2b2f35'} />
                  {w.count > 0 && <text x={cx} y={133 - h} textAnchor="middle" style={{ fill: '#f1efe9', fontWeight: 700, fontSize: 14 }}>{w.count}</text>}
                  <text x={cx} y="162" textAnchor="middle" style={{ fontSize: 13 }}>{i === 7 ? 'esta' : `${day} ${month}`}</text>
                </g>
              );
            })}
          </svg>
        </section>
        <section className="card stack">
          <h2>Series por músculo <span className="dim" style={{ fontSize: '0.9rem', textTransform: 'none', fontWeight: 500 }}>· 28 días</span></h2>
          {stats.muscles.length ? (
            <div className="bars">
              {stats.muscles.map((m) => (
                <div className="bar-row" key={m.muscle}>
                  <span>{m.muscle}</span>
                  <span className="bar-track"><span className="bar-fill" style={{ display: 'block', width: `${(m.sets / maxMuscle) * 100}%` }} /></span>
                  <span className="num" style={{ textAlign: 'right' }}>{m.sets}</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">Aquí verás qué músculos entrenas más cuando registres series.</p>}
        </section>
      </div>

      <section className="stack">
        <div className="row between">
          <h2>Recientes</h2>
          {recent.length > 0 && <Link href="/historial" className="btn btn-ghost btn-sm">Ver historial</Link>}
        </div>
        {recent.length ? <WorkoutList workouts={recent} /> : (
          <div className="card empty">
            <p>Todavía no has registrado nada. Empieza un entrenamiento y apunta tu primera serie.</p>
            <StartWorkout today={today} />
          </div>
        )}
      </section>
    </div>
  );
}
