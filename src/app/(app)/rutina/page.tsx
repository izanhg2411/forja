import type { Metadata } from 'next';
import { getDb } from '@/db';
import Link from 'next/link';
import { RoutineEditor } from '@/components/RoutineEditor';
import { RoutinePicker } from '@/components/RoutinePicker';
import { routineCatalog } from '@/lib/routine-catalog';
import { levelFor } from '@/lib/routine-suggest';
import { getUser } from '@/lib/auth';
import { listExercises, todayMadrid } from '@/lib/data';
import { getRoutine, weekdayOf } from '@/lib/routine';

export const metadata: Metadata = { title: 'Rutina' };

export default async function RoutinePage({ searchParams }: { searchParams: Promise<{ puesta?: string }> }) {
  const user = (await getUser())!;
  const db = await getDb();
  const today = todayMadrid();
  const [routine, exercises] = await Promise.all([getRoutine(db, user.id), listExercises(db, user.id)]);
  const has = !!routine?.days.some((d) => d.items.length);
  const justSet = (await searchParams).puesta === '1';
  const [cat, level] = has ? [null, null] : await Promise.all([routineCatalog(db, user.id), levelFor(db, user.id)]);
  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div>
        <div className="row between"><h1>Mi rutina</h1>
          <span className="row" style={{ gap: '0.4rem' }}>{has && <Link href="/rutina/elegir" className="btn btn-sm">🔄 Cambiar de rutina</Link>}<a href="/ejercicios" className="btn btn-sm btn-ghost">Ver ejercicios</a></span></div>
        {has && routine!.name !== 'Mi rutina' && <p style={{ marginTop: '0.4rem', fontWeight: 700 }}>📋 {routine!.name}</p>}
        <p className="muted" style={{ marginTop: '0.4rem' }}>
          Tu semana fija. Cada día de la app te propone lo que toca y, al empezar, te va marcando las series que llevas.
        </p>
      </div>
      {justSet && <p className="card" role="status" style={{ borderColor: 'var(--good)' }}>✅ Rutina puesta. Tu calendario y tus objetivos de PR ya se guían por ella. Puedes retocarla abajo.</p>}
      {!has && cat && level && (
        <section className="stack" style={{ gap: '0.8rem' }}>
          <div className="card stack" style={{ gap: '0.3rem', borderColor: 'var(--accent)' }}>
            <h2>¿No tienes rutina?</h2>
            <p className="muted">Elige una ya hecha y póntela con un botón, o créala tú abajo día a día.</p>
          </div>
          <RoutinePicker library={cat.library} community={cat.community} level={level} hasRoutine={false} />
          <h2 style={{ marginTop: '0.5rem' }}>O créala tú</h2>
        </section>
      )}
      <RoutineEditor
        initial={routine?.days ?? null}
        exercises={exercises.map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment }))}
        todayWeekday={weekdayOf(today)}
        today={today}
      />
    </div>
  );
}
