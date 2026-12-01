import type { Metadata } from 'next';
import { getDb } from '@/db';
import { StartWorkout } from '@/components/StartWorkout';
import { WorkoutList } from '@/components/WorkoutList';
import { getUser } from '@/lib/auth';
import { listWorkouts, todayMadrid } from '@/lib/data';

export const metadata: Metadata = { title: 'Historial' };

export default async function HistoryPage() {
  const user = (await getUser())!;
  const workouts = await listWorkouts(await getDb(), user.id, 200);
  const byMonth = new Map<string, typeof workouts>();
  for (const w of workouts) {
    const key = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(w.date + 'T12:00:00Z'));
    byMonth.set(key, [...(byMonth.get(key) ?? []), w]);
  }
  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row between">
        <h1>Historial</h1>
        <StartWorkout today={todayMadrid()} label="Nuevo" />
      </div>
      {workouts.length === 0 && <div className="card empty"><p>Aún no hay entrenamientos.</p></div>}
      {[...byMonth].map(([month, ws]) => (
        <section key={month} className="stack" style={{ gap: '0.7rem' }}>
          <h2 style={{ fontSize: '1rem', color: 'var(--muted)' }}>{month} · {ws.length}</h2>
          <WorkoutList workouts={ws} />
        </section>
      ))}
    </div>
  );
}
