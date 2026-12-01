import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { CopyRoutineButton } from '@/components/CopyRoutineButton';
import { getUser } from '@/lib/auth';
import { adminUser } from '@/lib/admin';
import { getWorkoutDetail, listWorkouts } from '@/lib/data';
import { bigKg, kg, longDate } from '@/lib/format';
import { getRoutine } from '@/lib/routine';

export const metadata: Metadata = { title: 'Usuario · Admin' };

const UUID = /^[0-9a-f-]{36}$/i;
const dt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = await getDb();
  const info = await adminUser(db, id);
  if (!info) notFound();
  const [workouts, routine] = await Promise.all([listWorkouts(db, id, 60), getRoutine(db, id)]);
  const details = await Promise.all(workouts.slice(0, 30).map((w) => getWorkoutDetail(db, id, w.id)));
  const { user } = info;
  const me = await getUser();

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <Link href="/admin" className="dim" style={{ fontSize: '0.9rem' }}>← Panel de admin</Link>
      <div>
        <p className="eyebrow">{user.isDemo ? 'Cuenta demo' : user.isAdmin ? 'Administrador' : 'Usuario'}</p>
        <h1>{user.name}</h1>
        <p className="muted" style={{ marginTop: '0.4rem' }}>{user.email} · registrado el {dt.format(user.createdAt)}</p>
      </div>

      <section className="stats" aria-label="Resumen">
        <div className="stat"><div className="value num">{workouts.length}</div><div className="label">entrenamientos</div></div>
        <div className="stat"><div className="value num">{workouts.reduce((n, w) => n + w.setCount, 0)}</div><div className="label">series</div></div>
        <div className="stat"><div className="value num">{bigKg(workouts.reduce((n, w) => n + w.volume, 0))}</div><div className="label">volumen</div></div>
        <div className="stat"><div className="value num">{routine?.days.filter((d) => d.items.length).length ?? 0}</div><div className="label">días con rutina</div></div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem', alignItems: 'start' }}>
        <section className="card stack" style={{ gap: '0.5rem' }}>
          <h2>Ejercicios que más hace</h2>
          {info.top.length ? (
            <table className="set-table"><thead><tr><th>Ejercicio</th><th>Series</th><th>Máx.</th></tr></thead>
              <tbody>{info.top.map((t) => <tr key={t.name}><td style={{ whiteSpace: 'normal' }}>{t.name}</td><td className="num">{t.sets}</td><td className="num">{kg(t.best)} kg</td></tr>)}</tbody>
            </table>
          ) : <p className="muted">Aún no ha registrado series.</p>}
        </section>
        <section className="card stack" style={{ gap: '0.5rem' }}>
          <h2>Rutina</h2>
          {routine && routine.days.some((d) => d.items.length) ? (
            <ul className="list" style={{ gap: '0.4rem' }}>
              {routine.days.map((d) => (
                <li key={d.weekday} style={{ fontSize: '0.92rem' }}>
                  <strong>{d.label}</strong>{' '}
                  {d.items.length ? <span className="muted">· {d.title || 'Entreno'}: {d.items.map((i) => i.name).join(', ')}</span> : <span className="dim">· Descanso</span>}
                </li>
              ))}
            </ul>
          ) : <p className="muted">No tiene rutina guardada.</p>}
          {me?.id !== user.id && !user.isDemo && (
            <CopyRoutineButton userId={user.id} name={user.name} hasRoutine={Boolean(routine?.days.some((d) => d.items.length))} />
          )}
        </section>
      </div>

      <section className="stack" style={{ gap: '0.8rem' }}>
        <h2>Entrenamientos {workouts.length > 30 && <span className="dim" style={{ fontSize: '0.9rem', textTransform: 'none' }}>· últimos 30</span>}</h2>
        {details.length === 0 && <div className="card empty"><p>Todavía no ha entrenado.</p></div>}
        {details.map(({ workout, groups, totals }) => (
          <details key={workout.id} className="card">
            <summary style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <span><strong>{workout.title || 'Entrenamiento'}</strong> <span className="muted">· {longDate(workout.date)}</span></span>
              <span className="muted num">{totals.sets} series · {bigKg(totals.volume)}</span>
            </summary>
            <div className="stack" style={{ gap: '0.8rem', marginTop: '0.8rem' }}>
              {groups.map((g) => (
                <div key={g.exerciseId}>
                  <strong style={{ fontSize: '0.95rem' }}>{g.name}</strong>
                  <span className="muted" style={{ fontSize: '0.9rem' }}> · {g.sets.map((s) => `${s.weight > 0 ? kg(s.weight) + ' kg' : 'Corporal'} × ${s.reps}${s.isRecord ? ' (PR)' : ''}`).join(' · ')}</span>
                </div>
              ))}
              {workout.notes && <p className="muted" style={{ fontStyle: 'italic' }}>«{workout.notes}»</p>}
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
