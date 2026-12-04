import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { seedBaseExercises } from '@/db/seed-base';
import { dayStatus, monthCalendar } from '@/lib/calendar';
import { addSet, createWorkout, listExercises, listWorkouts } from '@/lib/data';
import { goalText, parseReps, suggest, type Goal } from '@/lib/goals';
import { computeReview, finishWorkout, goalsForWorkout } from '@/lib/review';
import { applyTemplate, startFromRoutine } from '@/lib/routine';

describe('objetivos (doble progresión)', () => {
  it('lee el rango de repeticiones', () => {
    expect(parseReps('8-12')).toEqual({ low: 8, high: 12 });
    expect(parseReps('5')).toEqual({ low: 5, high: 5 });
    expect(parseReps('45 s')).toBeNull();
  });
  it('si llegaste al tope del rango, sube peso; si no, una repetición más', () => {
    const r = { low: 8, high: 12 };
    expect(suggest({ date: 'x', sets: [[80, 12], [80, 11]] }, r, 'Barra')).toMatchObject({ weight: 82.5, reps: 8, reason: 'subir' });
    expect(suggest({ date: 'x', sets: [[30, 12]] }, r, 'Mancuernas')).toMatchObject({ weight: 32, reason: 'subir' });
    expect(suggest({ date: 'x', sets: [[160, 12]] }, r, 'Máquina')).toMatchObject({ weight: 165 });
    expect(suggest({ date: 'x', sets: [[70, 9], [75, 6]] }, r, 'Barra')).toMatchObject({ weight: 75, reps: 7, reason: 'repetir' }); // +1, no +2
    expect(suggest({ date: 'x', sets: [[80, 9]] }, r, 'Barra')).toMatchObject({ weight: 80, reps: 10 });
    expect(suggest(null, r, 'Barra')).toMatchObject({ reason: 'primera' });
    expect(suggest({ date: 'x', sets: [[0, 12]] }, r, 'Peso corporal')).toMatchObject({ weight: 0, reps: 12, reason: 'repetir' });
  });
});

const goal = (exerciseId: number, name: string, weight: number, reps: number, sets = 3, reason: 'subir' | 'repetir' = 'repetir'): Goal => ({
  exerciseId, name, equipment: 'Barra', sets, reps: '8-12', range: { low: 8, high: 12 },
  suggestion: { weight, reps, reason, last: { weight: weight - 2.5, reps: 12, date: '2026-11-24' } }, lastBestE1rm: null,
});

describe('nota del entrenamiento', () => {
  const prev = new Map([[1, { e1rm: e(80, 10), topWeight: 80 }], [2, { e1rm: e(30, 10), topWeight: 30 }]]);
  function e(w: number, r: number) { return Math.round(w * (1 + Math.min(r, 12) / 30) * 10) / 10; }
  it('plan completo, objetivos cumplidos y récord → 9 o 10', () => {
    const r = computeReview({
      plan: [goal(1, 'Press banca', 82.5, 8), goal(2, 'Peck deck', 30, 11)],
      done: [{ exerciseId: 1, name: 'Press banca', sets: [[82.5, 9], [82.5, 8], [80, 10]], records: 1 },
        { exerciseId: 2, name: 'Peck deck', sets: [[30, 11], [30, 11], [30, 10]], records: 0 }],
      previousBest: prev, averageSets: null,
    });
    expect(r.score).toBeGreaterThanOrEqual(9);
    expect(r.good.join(' ')).toMatch(/Récord en Press banca/);
    expect(r.missing).toEqual([]);
  });
  it('falta un ejercicio y baja el peso → nota baja y dice qué ha faltado', () => {
    const r = computeReview({
      plan: [goal(1, 'Press banca', 82.5, 8), goal(2, 'Peck deck', 30, 11)],
      done: [{ exerciseId: 1, name: 'Press banca', sets: [[70, 8], [70, 7]], records: 0 }],
      previousBest: prev, averageSets: null,
    });
    expect(r.score).toBeLessThanOrEqual(4);
    expect(r.missing.join(' ')).toMatch(/Te faltó Peck deck/);
    expect(r.missing.join(' ')).toMatch(/hiciste 2 de 3 series/);
    expect(r.missing.join(' ')).toMatch(/Objetivo de Press banca: 82,5 kg × 8 \(llegaste a 70 × 8, menos que la última vez\)/);
    expect(r.missing.join(' ')).toMatch(/Objetivo de Press banca: 82,5 kg × 8/);
  });
  it('más peso con alguna repetición menos también cumple el objetivo', () => {
    const r = computeReview({ plan: [goal(1, 'Press banca', 70, 9)], done: [{ exerciseId: 1, name: 'Press banca', sets: [[75, 8], [75, 7], [60, 10]], records: 0 }], previousBest: prev, averageSets: null });
    expect(r.good.join(' ')).toMatch(/Objetivo cumplido en Press banca/);
    expect(r.missing.join(' ')).not.toMatch(/Objetivo de Press banca/);
  });
  it('una serie más pesada por debajo del rango después de otras buenas no es un fallo (36 × 8 y luego 38 × 6)', () => {
    const inc = (id: number, w: number, reps: number) => ({ ...goal(id, 'Press inclinado', w, reps), range: { low: 8, high: 12 } });
    const r = computeReview({
      plan: [inc(5, 34, 8)],
      done: [{ exerciseId: 5, name: 'Press inclinado', sets: [[36, 8], [38, 6], [38, 5]], records: 0 }],
      previousBest: new Map([[5, { e1rm: e(34, 7), topWeight: 34 }]]), averageSets: null,
      allTimeTop: new Map([[5, 36]]),
    });
    const bad = r.missing.join(' ');
    expect(bad).not.toMatch(/Press inclinado/);
    expect(r.good.join(' ')).toMatch(/Peso máximo de siempre en Press inclinado: 38 kg × 6 \(antes nunca pasaste de 36 kg\)/);
    expect(r.score).toBeGreaterThanOrEqual(8);
  });
  it('más peso que nunca nunca sale como «has rendido menos», aunque salgan pocas repeticiones', () => {
    const r = computeReview({ plan: null, done: [{ exerciseId: 1, name: 'Press banca', sets: [[85, 3]], records: 0 }], previousBest: prev, averageSets: 3, allTimeTop: new Map([[1, 80]]) });
    expect(r.missing.join(' ')).not.toMatch(/rendido menos/);
    expect(r.good.join(' ')).toMatch(/Peso máximo de siempre en Press banca/);
  });
  it('si no llegas y has ido a menos, lo dice en una sola línea', () => {
    const r = computeReview({ plan: [goal(1, 'Press banca', 80, 10)], done: [{ exerciseId: 1, name: 'Press banca', sets: [[80, 6], [80, 5], [80, 5]], records: 0 }], previousBest: prev, averageSets: null, allTimeTop: new Map([[1, 80]]) });
    expect(r.missing.join(' ')).toMatch(/Objetivo de Press banca: 80 kg × 10 \(llegaste a 80 × 6, menos que la última vez\)/);
    expect(r.missing).toHaveLength(1); // una sola línea por ejercicio
  });
  it('el cansancio cuenta: 38 × 6 después de 36 × 8 vale más que 38 × 6 en fresco', async () => {
    const { sessionBest } = await import('@/lib/review');
    expect(sessionBest([[36, 8], [38, 6]])).toBeGreaterThan(sessionBest([[38, 6]]));
    expect(sessionBest([[20, 10], [100, 3]])).toBe(sessionBest([[100, 3]])); // un calentamiento ligero no cansa
  });
  it('el orden cuenta: banca después de 3 series de inclinado no se compara con banca en fresco', async () => {
    const { priorFatigue } = await import('@/lib/review');
    const today = [{ exerciseId: 5, muscle: 'Pecho', reps: 8 }, { exerciseId: 5, muscle: 'Pecho', reps: 6 }, { exerciseId: 5, muscle: 'Pecho', reps: 5 }, { exerciseId: 1, muscle: 'Pecho', reps: 12 }];
    expect(priorFatigue(today, 1)).toBe(3);
    expect(priorFatigue([{ exerciseId: 9, muscle: 'Tríceps', reps: 10 }, { exerciseId: 1, muscle: 'Pecho', reps: 8 }], 1)).toBe(0.5); // músculo que ayuda: la mitad
    const banca = { ...goal(1, 'Press banca', 80, 9), muscle: 'Pecho' };
    const input = {
      plan: [banca], done: [{ exerciseId: 1, name: 'Press banca', muscle: 'Pecho', sets: [[60, 12], [75, 9], [70, 10]] as [number, number][], records: 0 }],
      previousBest: new Map([[1, { e1rm: e(80, 8), topWeight: 80 }]]), averageSets: null, allTimeTop: new Map([[1, 100]]),
    };
    const fresh = computeReview(input);
    expect(fresh.missing.join(' ')).toMatch(/Objetivo de Press banca/); // sin saber el orden, faltaría
    const r = computeReview({ ...input, orderFatigue: new Map([[1, { today: 3, last: 0 }]]) });
    expect(r.missing.join(' ')).not.toMatch(/Press banca/);
    expect(r.good.join(' ')).toMatch(/Objetivo de Press banca cumplido contando el cansancio: 75 × 9 después de 3 series de pecho \(la última vez fue lo primero\)/);
    expect(r.score).toBeGreaterThan(fresh.score);
  });
  it('si la última vez también iba igual de cansado, no hay ventaja', () => {
    const banca = { ...goal(1, 'Press banca', 80, 9), muscle: 'Pecho' };
    const r = computeReview({ plan: [banca], done: [{ exerciseId: 1, name: 'Press banca', muscle: 'Pecho', sets: [[75, 9]], records: 0 }],
      previousBest: new Map([[1, { e1rm: e(80, 8), topWeight: 80 }]]), averageSets: null, orderFatigue: new Map([[1, { today: 3, last: 3 }]]) });
    expect(r.missing.join(' ')).toMatch(/Objetivo de Press banca: 80 kg × 9 \(llegaste a 75 × 9/);
  });
  it('sin rutina: compara con tus series de siempre', () => {
    const r = computeReview({ plan: null, done: [{ exerciseId: 1, name: 'Press banca', sets: [[80, 10], [80, 10]], records: 0 }], previousBest: prev, averageSets: 18 });
    expect(r.missing.join(' ')).toMatch(/Has hecho 2 series; sueles hacer unas 18/);
    expect(r.score).toBeGreaterThanOrEqual(1);
    expect(computeReview({ plan: null, done: [], previousBest: new Map(), averageSets: null }).score).toBe(1);
  });
});

describe('calendario', () => {
  it('estado de cada día', () => {
    const base = { today: '2026-12-10', firstDay: '2026-11-01' };
    expect(dayStatus({ ...base, date: '2026-12-08', planned: true, trained: true })).toBe('done');
    expect(dayStatus({ ...base, date: '2026-12-08', planned: true, trained: false })).toBe('missed');
    expect(dayStatus({ ...base, date: '2026-12-07', planned: false, trained: true })).toBe('extra');
    expect(dayStatus({ ...base, date: '2026-12-10', planned: true, trained: false })).toBe('today');
    expect(dayStatus({ ...base, date: '2026-12-11', planned: true, trained: false })).toBe('planned');
    expect(dayStatus({ ...base, date: '2026-10-06', planned: true, trained: false })).toBe('before'); // antes de usar la app
  });
});

describe('terminar entrenamiento (con base de datos)', () => {
  let db: DB, u: string;
  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    await seedBaseExercises(db);
    [{ id: u }] = await db.insert(schema.users).values({ name: 'U', email: 'u@x.es', passwordHash: 'x' }).returning();
    await applyTemplate(db, u, [{ weekday: 2, title: 'Pecho', exercises: [{ name: 'Press banca', sets: 3, reps: '8-12' }, { name: 'Peck deck en máquina', sets: 3, reps: '8-12' }] }]);
  });

  it('objetivos según la sesión anterior, nota guardada y calendario', async () => {
    const ex = Object.fromEntries((await listExercises(db, u)).map((e) => [e.name, e.id]));
    const w1 = await startFromRoutine(db, u, 2, '2026-11-24');
    for (const [w, r] of [[80, 12], [80, 12], [80, 11]]) await addSet(db, u, w1.id, { exerciseId: ex['Press banca'], weight: w, reps: r, rpe: null });
    const w2 = await startFromRoutine(db, u, 2, '2026-12-01');
    const goals = (await goalsForWorkout(db, u, w2.id, (await listWorkouts(db, u)).find((x) => x.id === w2.id)!.routineDayId, '2026-12-01'))!;
    expect(goals[0].suggestion).toMatchObject({ weight: 82.5, reps: 8, reason: 'subir' });
    expect(goalText(goals[0])).toBe('82,5 kg × 8 · la última vez 80 × 12, toca subir');
    expect(goals[1].suggestion?.reason).toBe('primera');
    for (const [w, r] of [[82.5, 8], [82.5, 8], [82.5, 9]]) await addSet(db, u, w2.id, { exerciseId: ex['Press banca'], weight: w, reps: r, rpe: null });
    const review = await finishWorkout(db, u, w2.id);
    expect(review.missing.join(' ')).toMatch(/Te faltó Peck deck en máquina/);
    expect(review.good.join(' ')).toMatch(/Objetivo cumplido en Press banca/);
    const saved = (await listWorkouts(db, u)).find((x) => x.id === w2.id)!;
    expect(saved.score).toBe(review.score);

    const cal = await monthCalendar(db, u, '2026-12', '2026-12-10');
    const st = Object.fromEntries(cal.days.map((d) => [d.date, d.status]));
    expect(st['2026-12-01']).toBe('done'); // martes entrenado
    expect(st['2026-12-08']).toBe('missed'); // martes sin ir
    expect(st['2026-12-15']).toBe('planned');
    expect(cal.days[0].date).toBe('2026-11-30'); // la semana empieza en lunes
    expect(cal.summary).toMatchObject({ done: 1, missed: 1 });
  });
  it('el caso real: banca primero la última vez, hoy después de inclinado con 38 kg por primera vez', async () => {
    const ex = Object.fromEntries((await listExercises(db, u)).map((e) => [e.name, e.id]));
    const inc = ex['Press inclinado con mancuernas'], banca = ex['Press banca'];
    await applyTemplate(db, u, [{ weekday: 4, title: 'Pecho', exercises: [{ name: 'Press inclinado con mancuernas', sets: 3, reps: '8-12' }, { name: 'Press banca', sets: 3, reps: '8-12' }] }]);
    const old = await createWorkout(db, u, { date: '2026-12-04', title: '' });
    for (const [w, r] of [[36, 8]]) await addSet(db, u, old.id, { exerciseId: inc, weight: w, reps: r, rpe: null });
    const w1 = await createWorkout(db, u, { date: '2026-12-07', title: '' }); // la última vez: banca lo primero
    for (const [w, r] of [[80, 8], [75, 9]]) await addSet(db, u, w1.id, { exerciseId: banca, weight: w, reps: r, rpe: null });
    for (const [w, r] of [[34, 7], [34, 7]]) await addSet(db, u, w1.id, { exerciseId: inc, weight: w, reps: r, rpe: null });
    const w2 = await startFromRoutine(db, u, 4, '2026-12-10'); // hoy: inclinado primero y luego banca
    for (const [w, r] of [[36, 8], [38, 6], [38, 5]]) await addSet(db, u, w2.id, { exerciseId: inc, weight: w, reps: r, rpe: null });
    for (const [w, r] of [[60, 12], [75, 9], [70, 10]]) await addSet(db, u, w2.id, { exerciseId: banca, weight: w, reps: r, rpe: null });
    const review = await finishWorkout(db, u, w2.id);
    const bad = review.missing.join(' ');
    expect(bad).not.toMatch(/Press banca|Press inclinado/);
    expect(review.good.join(' ')).toMatch(/Peso máximo de siempre en Press inclinado con mancuernas: 38 kg × 6/);
    expect(review.good.join(' ')).toMatch(/Objetivo de Press banca cumplido contando el cansancio/);
  });
});

describe('cambiar de máquina', () => {
  it('otro ejercicio del mismo músculo cuenta en lugar del planeado', () => {
    const plan = [{ ...goal(1, 'Press banca', 60, 8), muscle: 'Pecho' }, { ...goal(5, 'Peck deck en máquina', 30, 8), muscle: 'Pecho' }];
    const r = computeReview({
      plan,
      done: [{ exerciseId: 1, name: 'Press banca', muscle: 'Pecho', sets: [[60, 8], [60, 8], [60, 8]], records: 0 },
        { exerciseId: 9, name: 'Contractor en máquina', muscle: 'Pecho', sets: [[65, 8], [65, 8], [65, 8]], records: 0 }],
      previousBest: new Map(), averageSets: null,
    });
    expect(r.good.join(' ')).toMatch(/Has cambiado Peck deck en máquina por Contractor en máquina/);
    expect(r.missing.join(' ')).not.toMatch(/Te faltó Peck deck/);
    expect(r.parts[0].points).toBe(4); // plan completo
  });
});

describe('arreglo puntual del dueño', () => {
  it('añade el contractor a su entrenamiento del 1 de diciembre una sola vez y pone nota', async () => {
    const { applyOwnerFixes } = await import('@/lib/owner');
    const { OWNER_ROUTINE } = await import('@/lib/templates');
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    const db = d as unknown as DB;
    await seedBaseExercises(db);
    const [{ id }] = await db.insert(schema.users).values({ name: 'Izan', email: 'izanelgarrapatoso@gmail.com', passwordHash: 'x' }).returning();
    await applyTemplate(db, id, OWNER_ROUTINE);
    const ex = Object.fromEntries((await listExercises(db, id)).map((e) => [e.name, e.id]));
    const w = await startFromRoutine(db, id, 2, '2026-12-01');
    for (const n of ['Press banca', 'Press inclinado con mancuernas', 'Extensión de tríceps en polea con barra recta', 'Extensión de tríceps unilateral en polea']) {
      for (let i = 0; i < 3; i++) await addSet(db, id, w.id, { exerciseId: ex[n], weight: 30, reps: 10, rpe: null });
    }
    expect(await applyOwnerFixes(db)).toMatch(/añadidas 3 series, nota \d+/);
    expect(await applyOwnerFixes(db)).toMatch(/ya estaba/);
    const saved = (await listWorkouts(db, id)).find((x) => x.id === w.id)!;
    expect(saved.setCount).toBe(15);
    expect(saved.review!.good.join(' ')).toMatch(/Has cambiado Peck deck en máquina por Contractor en máquina/);
    expect(saved.review!.missing.join(' ')).not.toMatch(/Te faltó/);
  });
});
