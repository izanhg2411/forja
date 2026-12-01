import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { OnlineDot, StreakBadge, streakMessage } from '@/components/StreakBadge';
import { WorkoutDetails } from '@/components/WorkoutDetails';
import { getUser } from '@/lib/auth';
import { getWorkoutDetail, listWorkouts, todayMadrid } from '@/lib/data';
import { bigKg } from '@/lib/format';
import { getRoutine } from '@/lib/routine';
import { areFriends, isOnline, lastSeenText, publicProfile, userStreak } from '@/lib/social';

export const metadata: Metadata = { title: 'Perfil' };

export default async function FriendPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = (await getUser())!;
  const db = await getDb();
  // solo amigos (o el admin) pueden ver el perfil; para el resto «no existe»
  if (id !== me.id && !me.isAdmin && !(await areFriends(db, me.id, id))) notFound();
  const p = await publicProfile(db, id);
  if (!p) notFound();
  const today = todayMadrid();
  const [streak, workouts, routine] = await Promise.all([userStreak(db, id, today), listWorkouts(db, id, 60), getRoutine(db, id)]);
  const details = await Promise.all(workouts.slice(0, 30).map((w) => getWorkoutDetail(db, id, w.id)));

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <Link href="/amigos" className="dim" style={{ fontSize: '0.9rem' }}>← Amigos</Link>
      <div className="row between">
        <div className="row" style={{ gap: '0.9rem' }}>
          <span className="avatar-sm" style={{ width: 54, height: 54, fontSize: '1.5rem' }} aria-hidden="true">{p.name[0]?.toUpperCase()}</span>
          <div>
            <h1>{p.name}</h1>
            <OnlineDot online={isOnline(p.lastActiveAt)} label={lastSeenText(p.lastActiveAt)} />
          </div>
        </div>
      </div>

      <section className="card stack" style={{ gap: '0.4rem' }}>
        <div className="row between"><h2>Racha</h2><StreakBadge s={streak} /></div>
        <p className="muted">{streakMessage(streak, false, today)} · mejor racha: <span className="num">{streak.best}</span> {streak.best === 1 ? 'día' : 'días'}</p>
      </section>

      <section className="stats" aria-label="Resumen">
        <div className="stat"><div className="value num">{workouts.length}</div><div className="label">entrenamientos</div></div>
        <div className="stat"><div className="value num">{workouts.reduce((n, w) => n + w.setCount, 0)}</div><div className="label">series</div></div>
        <div className="stat"><div className="value num">{bigKg(workouts.reduce((n, w) => n + w.volume, 0))}</div><div className="label">volumen</div></div>
        <div className="stat"><div className="value num">{routine?.days.filter((d) => d.items.length).length ?? 0}</div><div className="label">días de entreno a la semana</div></div>
      </section>

      {routine && routine.days.some((d) => d.items.length) && (
        <details className="card">
          <summary style={{ cursor: 'pointer' }}><h2 style={{ display: 'inline' }}>Su rutina</h2> <span className="muted">· ver los 7 días</span></summary>
          <ul className="list" style={{ gap: '0.4rem' }}>
            {routine.days.map((d) => (
              <li key={d.weekday} style={{ fontSize: '0.93rem' }}>
                <strong>{d.label}</strong>{' '}
                {d.items.length ? <span className="muted">· {d.title || 'Entreno'}: {d.items.map((i) => `${i.name} ${i.sets}×${i.reps}`).join(', ')}</span> : <span className="dim">· Descanso</span>}
              </li>
            ))}
          </ul>
        </details>
      )}

      <section className="stack" style={{ gap: '0.8rem' }}>
        <h2>Entrenamientos {workouts.length > 30 && <span className="dim" style={{ fontSize: '0.9rem', textTransform: 'none' }}>· últimos 30</span>}</h2>
        <WorkoutDetails details={details} openFirst />
      </section>
    </div>
  );
}
