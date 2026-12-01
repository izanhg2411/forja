import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { seedBaseExercises } from '@/db/seed-base';
import {
  addSet, createExercise, createWorkout, dashboard, deleteExercise, deleteSet, deleteWorkout, exerciseProgress,
  getWorkoutDetail, HttpError, listExercises, listWorkouts,
} from '@/lib/data';
import { createDemoUser } from '@/lib/demo';

let db: DB;
let ana: string, beto: string, bench: number;

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  await seedBaseExercises(db);
  await seedBaseExercises(db); // dos veces: no debe duplicar
  [{ id: ana }] = await db.insert(schema.users).values({ name: 'Ana', email: 'ana@x.es', passwordHash: 'x' }).returning();
  [{ id: beto }] = await db.insert(schema.users).values({ name: 'Beto', email: 'beto@x.es', passwordHash: 'x' }).returning();
  bench = (await listExercises(db, ana)).find((e) => e.name === 'Press banca')!.id;
});

const status = async (p: Promise<unknown>) => p.then(() => 200, (e) => (e instanceof HttpError ? e.status : 500));

describe('datos', () => {
  it('siembra el catálogo base sin duplicados', async () => {
    const list = await listExercises(db, ana);
    expect(new Set(list.map((e) => e.name)).size).toBe(list.length);
    expect(list.length).toBeGreaterThanOrEqual(100);
  });

  it('registra series y marca récords', async () => {
    const w1 = await createWorkout(db, ana, { date: '2026-11-02', title: 'Empuje' });
    const a = await addSet(db, ana, w1.id, { exerciseId: bench, weight: 60, reps: 5, rpe: null });
    const b = await addSet(db, ana, w1.id, { exerciseId: bench, weight: 60, reps: 5, rpe: 8 });
    expect([a.isRecord, b.isRecord]).toEqual([true, false]);
    const w2 = await createWorkout(db, ana, { date: '2026-11-09', title: 'Empuje' });
    const c = await addSet(db, ana, w2.id, { exerciseId: bench, weight: 62.5, reps: 5, rpe: null });
    expect(c.isRecord).toBe(true);
    expect(c.e1rm).toBe(72.9);

    const detail = await getWorkoutDetail(db, ana, w1.id);
    expect(detail.totals).toEqual({ sets: 2, volume: 600, exercises: 1 });
    const prog = await exerciseProgress(db, ana, bench);
    expect(prog.points.map((p) => p.bestE1rm)).toEqual([70, 72.9]);
    expect(prog.recordCount).toBe(2);
    expect((await listWorkouts(db, ana))[0].date).toBe('2026-11-09');
  });

  it('aísla los datos de cada usuario', async () => {
    const w = await createWorkout(db, ana, { date: '2026-11-10', title: '' });
    const s = await addSet(db, ana, w.id, { exerciseId: bench, weight: 40, reps: 10, rpe: null });
    expect(await status(getWorkoutDetail(db, beto, w.id))).toBe(404);
    expect(await status(addSet(db, beto, w.id, { exerciseId: bench, weight: 1, reps: 1, rpe: null }))).toBe(404);
    expect(await status(deleteSet(db, beto, s.id))).toBe(404);
    expect(await status(deleteWorkout(db, beto, w.id))).toBe(404);
    expect(await listWorkouts(db, beto)).toEqual([]);
    expect((await exerciseProgress(db, beto, bench)).points).toEqual([]);
  });

  it('ejercicios propios: visibles solo para su dueño, sin nombres repetidos', async () => {
    const mine = await createExercise(db, ana, { name: 'Remo Meadows', muscle: 'Espalda' });
    expect(await status(createExercise(db, ana, { name: 'remo meadows', muscle: 'Espalda' }))).toBe(409);
    expect(await status(createExercise(db, ana, { name: 'PRESS BANCA', muscle: 'Pecho' }))).toBe(409);
    expect((await listExercises(db, beto)).some((e) => e.id === mine.id)).toBe(false);
    const w = await createWorkout(db, beto, { date: '2026-11-10', title: '' });
    expect(await status(addSet(db, beto, w.id, { exerciseId: mine.id, weight: 10, reps: 10, rpe: null }))).toBe(404);
    expect(await status(deleteExercise(db, beto, mine.id))).toBe(404);
    expect(await status(deleteExercise(db, ana, bench))).toBe(404); // los base no se borran
    await deleteExercise(db, ana, mine.id);
  });

  it('borrar un entrenamiento borra sus series', async () => {
    const w = await createWorkout(db, ana, { date: '2026-11-11', title: 'Borrar' });
    await addSet(db, ana, w.id, { exerciseId: bench, weight: 20, reps: 5, rpe: null });
    await deleteWorkout(db, ana, w.id);
    expect(await status(getWorkoutDetail(db, ana, w.id))).toBe(404);
  });

  it('la demo genera un historial coherente', async () => {
    const id = await createDemoUser(db, '2026-12-01', 'x');
    const stats = await dashboard(db, id, '2026-12-01');
    expect(stats.totalWorkouts).toBe(27);
    expect(stats.streakWeeks).toBe(10);
    expect(stats.weeks).toHaveLength(8);
    const squat = (await listExercises(db, id)).find((e) => e.name === 'Sentadilla')!.id;
    const prog = await exerciseProgress(db, id, squat);
    expect(prog.points.at(-1)!.bestE1rm).toBeGreaterThan(prog.points[0].bestE1rm);
  });
});
