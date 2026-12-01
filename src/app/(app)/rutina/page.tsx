import type { Metadata } from 'next';
import { getDb } from '@/db';
import { RoutineEditor } from '@/components/RoutineEditor';
import { getUser } from '@/lib/auth';
import { listExercises, todayMadrid } from '@/lib/data';
import { getRoutine, weekdayOf } from '@/lib/routine';

export const metadata: Metadata = { title: 'Rutina' };

export default async function RoutinePage() {
  const user = (await getUser())!;
  const db = await getDb();
  const today = todayMadrid();
  const [routine, exercises] = await Promise.all([getRoutine(db, user.id), listExercises(db, user.id)]);
  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div>
        <div className="row between"><h1>Mi rutina</h1><a href="/ejercicios" className="btn btn-sm btn-ghost">Ver ejercicios</a></div>
        <p className="muted" style={{ marginTop: '0.4rem' }}>
          Tu semana fija. Cada día de la app te propone lo que toca y, al empezar, te va marcando las series que llevas.
        </p>
      </div>
      <RoutineEditor
        initial={routine?.days ?? null}
        exercises={exercises.map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment }))}
        todayWeekday={weekdayOf(today)}
        today={today}
      />
    </div>
  );
}
