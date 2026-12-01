import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { StartWorkout } from '@/components/StartWorkout';
import { WorkoutList } from '@/components/WorkoutList';
import { getUser } from '@/lib/auth';
import { dashboard, listWorkouts, todayMadrid } from '@/lib/data';
import { bigKg, dayMonth } from '@/lib/format';

export const metadata: Metadata = { title: 'Entrenar' };

export default async function TrainPage() {
  const user = (await getUser())!;
  const db = await getDb();
  const today = todayMadrid();
  const [stats, recent] = await Promise.all([dashboard(db, user.id, today), listWorkouts(db, user.id, 4)]);
  const todays = recent.find((w) => w.date === today);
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
          : <StartWorkout today={today} />}
      </div>

      <section className="stats" aria-label="Resumen">
        <div className="stat"><div className="value num">{stats.streakWeeks}</div><div className="label">semanas seguidas entrenando</div></div>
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
