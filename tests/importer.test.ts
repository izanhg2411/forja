import { existsSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { seedBaseExercises } from '@/db/seed-base';
import { exerciseProgress, getWorkoutDetail, listExercises, listWorkouts } from '@/lib/data';
import { exportCsv, importRows, parseCsv } from '@/lib/importer';
import { applyTemplate } from '@/lib/routine';
import { userStreak } from '@/lib/social';
import { OWNER_ROUTINE } from '@/lib/templates';

let db: DB, izan: string;
// Las notas reales de Izan no se suben al repositorio (son datos personales): estas pruebas
// solo se ejecutan donde está el archivo. Las de formato y errores se ejecutan siempre.
const FIXTURE = 'tests/fixtures/notas-izan.csv';
const hasNotes = existsSync(FIXTURE);
const csv = hasNotes ? readFileSync(FIXTURE, 'utf8') : '';

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  await seedBaseExercises(db);
  [{ id: izan }] = await db.insert(schema.users).values({ name: 'Izan', email: 'i@x.es', passwordHash: 'x' }).returning();
});

describe('importar CSV', () => {
  it.skipIf(!hasNotes)('lee el archivo de las notas de Izan sin errores', () => {
    const { rows, errors } = parseCsv(csv);
    expect(errors).toEqual([]);
    expect(rows.filter((r) => r.exercise).length).toBe(1128);
  });

  it.skipIf(!hasNotes)('revisa, importa y no duplica al volver a importar', async () => {
    const { rows } = parseCsv(csv);
    const dry = await importRows(db, izan, rows, true);
    expect(dry).toMatchObject({ workouts: 149, withSets: 68, sets: 1128, skipped: 0, newExercises: [], from: '2026-01-01', to: '2026-11-29' });
    expect(await listWorkouts(db, izan)).toHaveLength(0); // revisar no guarda nada
    await importRows(db, izan, rows, false);
    expect(await listWorkouts(db, izan, 500)).toHaveLength(149);
    const again = await importRows(db, izan, rows, false);
    expect(again).toMatchObject({ workouts: 0, skipped: 149 });
  });

  it.skipIf(!hasNotes)('los datos quedan bien: series, notas, récords y progreso', async () => {
    const ws = await listWorkouts(db, izan, 500);
    const nov24 = ws.find((w) => w.date === '2026-11-24')!;
    const d = await getWorkoutDetail(db, izan, nov24.id);
    expect(d.workout.title).toBe('Pecho y tríceps');
    expect(d.groups[0]).toMatchObject({ name: 'Press banca' });
    expect(d.groups[0].sets.map((s) => `${s.weight}x${s.reps}`)).toEqual(['60x6', '80x2', '95x1', '60x24']);
    expect(d.workout.notes).toContain('105 kg sin completar');
    expect(d.groups[0].sets.every((s) => s.restSec === null)).toBe(true); // no se inventan descansos
    const bench = (await listExercises(db, izan)).find((e) => e.name === 'Press banca')!.id;
    const p = await exerciseProgress(db, izan, bench);
    expect(p.best).toMatchObject({ weight: 100, reps: 1, date: '2026-10-27' }); // su PR de 100 kg
    expect(ws.find((w) => w.date === '2026-03-02')).toMatchObject({ setCount: 0, title: 'Entreno' });
  });

  it.skipIf(!hasNotes)('exporta en el mismo formato y se puede volver a leer', async () => {
    const out = await exportCsv(db, izan);
    const { rows, errors } = parseCsv(out);
    expect(errors).toEqual([]);
    expect(rows.filter((r) => r.exercise).length).toBe(1128);
    expect(new Set(rows.map((r) => `${r.date}|${r.title}`)).size).toBe(149);
  });

  it('detecta errores, acepta comas y DD/MM/AAAA, y crea ejercicios que no existen', async () => {
    const bad = parseCsv('fecha;ejercicio;peso_kg;reps\n2026-02-30;Press banca;60;8\n2026-03-01;Press banca;abc;8\n2026-03-01;Press banca;60;0');
    expect(bad.errors).toHaveLength(3);
    const ok = parseCsv('fecha,entreno,ejercicio,grupo,material,peso_kg,reps\n05/03/2026,Extra,"Remo, raro",Espalda,Polea,40,10');
    expect(ok.errors).toEqual([]);
    expect(ok.rows[0]).toMatchObject({ date: '2026-03-05', exercise: 'Remo, raro', weight: 40 });
    const [{ id: otro }] = await db.insert(schema.users).values({ name: 'Otro', email: 'o@x.es', passwordHash: 'x' }).returning();
    const r = await importRows(db, otro, ok.rows, false);
    expect(r.newExercises).toEqual(['Remo, raro']);
    const mine = (await listExercises(db, otro)).find((e) => e.name === 'Remo, raro')!;
    expect(mine).toMatchObject({ muscle: 'Espalda', equipment: 'Polea', userId: otro });
    expect((await listExercises(db, izan)).some((e) => e.name === 'Remo, raro')).toBe(false);
    await db.delete(schema.users).where(eq(schema.users.id, otro));
  });

  it.skipIf(!hasNotes)('racha de Izan tras importar (informativo)', async () => {
    await applyTemplate(db, izan, OWNER_ROUTINE);
    const s = await userStreak(db, izan, '2026-12-01');
    console.log('RACHA', JSON.stringify(s));
    expect(s.status).not.toBe('no_routine');
  });
});

describe('importar reemplazando', () => {
  it('corrige una importación: borra lo de esas fechas y lo vuelve a crear, sin duplicar', async () => {
    const [u] = await db.insert(schema.users).values({ name: 'Rep', email: `rep${Date.now()}@x.es`, passwordHash: 'x' }).returning();
    const csv = (ex: string) => `fecha;entreno;ejercicio;grupo;material;peso_kg;reps;rpe;notas\n2026-03-02;Pierna;${ex};Cuádriceps;Máquina;100;8;;\n`;
    await importRows(db, u.id, parseCsv(csv('Leg press')).rows, false);
    const fix = await importRows(db, u.id, parseCsv(csv('Prensa en máquina')).rows, false, true);
    expect(fix.replaced).toBe(1);
    const ws = await db.select().from(schema.workouts).where(eq(schema.workouts.userId, u.id));
    expect(ws).toHaveLength(1);
    const names = (await db.select({ n: schema.exercises.name }).from(schema.sets).innerJoin(schema.exercises, eq(schema.exercises.id, schema.sets.exerciseId)).where(eq(schema.sets.workoutId, ws[0].id))).map((r) => r.n);
    expect(names).toEqual(['Prensa en máquina']);
  });
});
