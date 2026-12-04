import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { BASE_EXERCISES, seedBaseExercises } from '@/db/seed-base';
import { listWorkouts } from '@/lib/data';
import { importRows } from '@/lib/importer';
import { ALIASES, guessKind, matchExercise, parseNotes, readDate, readSets, resolveExercises } from '@/lib/notes-import';

// Solo notas inventadas: nunca datos reales de nadie.
const today = '2026-12-04';
const sets = (t: string) => readSets(t).map((s) => [s.weight, s.reps]);
const names = BASE_EXERCISES.map((e) => e.name);

describe('leer notas', () => {
  it('entiende las fechas habituales', () => {
    expect(readDate('Lunes 3/11 Pecho', today)).toEqual({ date: '2026-11-03', rest: 'Pecho' });
    expect(readDate('20/12', today)?.date).toBe('2025-12-20'); // sin año: el último que no sea futuro
    expect(readDate('2026-01-05', today)?.date).toBe('2026-01-05');
    expect(readDate('3 de noviembre de 2025 - pierna', today)).toEqual({ date: '2025-11-03', rest: 'pierna' });
    expect(readDate('Press banca 80x8', today)).toBeNull();
  });

  it('entiende las formas de apuntar series', () => {
    expect(sets('80x8, 80x8, 75x10')).toEqual([[80, 8], [80, 8], [75, 10]]);
    expect(sets('3x5 100kg')).toEqual([[100, 5], [100, 5], [100, 5]]);
    expect(sets('4x8 @ 60')).toEqual(Array(4).fill([60, 8]));
    expect(sets('60kg: 10, 8, 8')).toEqual([[60, 10], [60, 8], [60, 8]]);
    expect(sets('80: 8/8/7')).toEqual([[80, 8], [80, 8], [80, 7]]);
    expect(sets('10, 8, 7')).toEqual([[0, 10], [0, 8], [0, 7]]);
    expect(sets('120 x 12 x 3')).toEqual(Array(3).fill([120, 12]));
    expect(sets('22,5x10')).toEqual([[22.5, 10]]);
  });

  it('lee un bloc de notas entero', () => {
    const r = parseNotes(`Lunes 3/11 Pecho
- Press banca: 80x8, 80x8, 75x10
- Aperturas 3x12 14kg
Fondos 10, 8, 7

5/11 Pierna
Sentadilla
100x8
100x6 al fallo
esto no es nada
`, today);
    expect(r.days).toBe(2);
    expect(r.rows).toHaveLength(11);
    expect(r.rows[0]).toMatchObject({ date: '2026-11-03', title: 'Pecho', exercise: 'Press banca', weight: 80, reps: 8 });
    expect(r.rows.at(-1)).toMatchObject({ date: '2026-11-05', exercise: 'Sentadilla', weight: 100, reps: 6 });
    expect(r.unread.map((u) => u.line)).toEqual([10]);
  });

  it('pasa los nombres de siempre al ejercicio del catálogo', () => {
    for (const v of Object.values(ALIASES)) expect(names, v).toContain(v);
    expect(matchExercise('banca', names)).toBe('Press banca');
    expect(matchExercise('Jalón al pecho', names)).toBeTruthy();
    expect(matchExercise('Extensiones de cuádriceps', names)).toBe('Extensión de cuádriceps en máquina');
    expect(matchExercise('Seated Dip', names)).toBe('Fondos en máquina');
    expect(matchExercise('Malabares con fuego', names)).toBeNull();
    expect(guessKind('Curl araña')).toEqual({ muscle: 'Bíceps', equipment: 'Otro' });
  });
});

describe('importar notas', () => {
  let db: DB, userId: string;
  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    await seedBaseExercises(db);
    [{ id: userId }] = await db.insert(schema.users).values({ name: 'Prueba', email: 'p@x.es', passwordHash: 'x' }).returning();
  });

  it('crea los entrenos con los ejercicios del catálogo y no duplica', async () => {
    const { rows } = parseNotes('2/12 Torso\nbanca 70x10, 70x8\nCurl araña 12, 10\n', today);
    const matched = resolveExercises(rows, names);
    expect(matched).toEqual([{ from: 'banca', to: 'Press banca' }]);
    const s = await importRows(db, userId, rows, false);
    expect(s).toMatchObject({ workouts: 1, sets: 4, newExercises: ['Curl araña'] });
    expect((await listWorkouts(db, userId)).length).toBe(1);
    const again = await importRows(db, userId, resolveExercises(parseNotes('2/12 Torso\nbanca 70x10\n', today).rows, names) && parseNotes('2/12 Torso\nbanca 70x10\n', today).rows, true);
    expect(again.skipped).toBe(1);
  });
});
