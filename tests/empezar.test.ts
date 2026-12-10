import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { seedBaseExercises } from '@/db/seed-base';
import { addSet, listExercises, listWorkouts, startWorkout } from '@/lib/data';
import { addRoutineItem, setDayTitle, startFromRoutine } from '@/lib/routine';

let db: DB;
let u: string, row: number;

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  await seedBaseExercises(db);
  [{ id: u }] = await db.insert(schema.users).values({ name: 'Izan', email: 'i@x.es', passwordHash: 'x' }).returning();
  row = (await listExercises(db, u))[0].id;
});

describe('empezar entrenamiento', () => {
  it('no crea otro vacío si ya hay uno sin terminar ese día: sigue con el que tiene series', async () => {
    const a = await startWorkout(db, u, { date: '2026-12-10', title: '' });
    await addSet(db, u, a.id, { exerciseId: row, weight: 60, reps: 10, rpe: null });
    const b = await startWorkout(db, u, { date: '2026-12-10', title: '' });
    const c = await startWorkout(db, u, { date: '2026-12-10', title: '' });
    expect(b.id).toBe(a.id);
    expect(c.id).toBe(a.id);
    expect((await listWorkouts(db, u)).filter((w) => w.date === '2026-12-10')).toHaveLength(1);
  });

  it('empezar el día de la rutina reutiliza el entreno libre que ya habías empezado', async () => {
    await setDayTitle(db, u, 3, 'Espalda y bíceps');
    await addRoutineItem(db, u, 3, { exerciseId: row, sets: 3, reps: '8-10' });
    const free = await startWorkout(db, u, { date: '2026-12-11', title: '' });
    await addSet(db, u, free.id, { exerciseId: row, weight: 70, reps: 8, rpe: null });
    const w = await startFromRoutine(db, u, 3, '2026-12-11');
    expect(w.id).toBe(free.id);
    const [saved] = (await listWorkouts(db, u)).filter((x) => x.date === '2026-12-11');
    expect(saved.title).toBe('Espalda y bíceps');
    expect(saved.routineDayId).not.toBeNull();
  });
});
