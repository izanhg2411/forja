import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, sets, workouts } from '@/db/schema';
import { e1rm, markRecords, progressByDay, round1, weekStreak, type SetLike } from './calc';

/** Error con estado HTTP, para devolverlo tal cual desde las rutas de la API. */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// ---------- Ejercicios ----------

export async function listExercises(db: DB, userId: string) {
  return db.select().from(exercises)
    .where(or(isNull(exercises.userId), eq(exercises.userId, userId)))
    .orderBy(asc(exercises.muscle), asc(exercises.name));
}

async function assertExerciseVisible(db: DB, userId: string, exerciseId: number) {
  const [ex] = await db.select({ id: exercises.id }).from(exercises)
    .where(and(eq(exercises.id, exerciseId), or(isNull(exercises.userId), eq(exercises.userId, userId)))).limit(1);
  if (!ex) throw new HttpError(404, 'Ese ejercicio no existe');
}

export async function createExercise(db: DB, userId: string, input: { name: string; muscle: string; equipment?: string }) {
  const clash = await db.select({ id: exercises.id }).from(exercises).where(and(
    sql`lower(${exercises.name}) = lower(${input.name})`,
    or(isNull(exercises.userId), eq(exercises.userId, userId)),
  )).limit(1);
  if (clash.length) throw new HttpError(409, 'Ya tienes un ejercicio con ese nombre');
  const [row] = await db.insert(exercises).values({ ...input, userId }).returning();
  return row;
}

export async function deleteExercise(db: DB, userId: string, id: number) {
  const res = await db.delete(exercises).where(and(eq(exercises.id, id), eq(exercises.userId, userId))).returning({ id: exercises.id });
  if (!res.length) throw new HttpError(404, 'Solo puedes borrar ejercicios creados por ti');
}

// ---------- Entrenamientos ----------

export async function getOwnedWorkout(db: DB, userId: string, id: number) {
  const [w] = await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId))).limit(1);
  if (!w) throw new HttpError(404, 'Entrenamiento no encontrado');
  return w;
}

export async function createWorkout(db: DB, userId: string, input: { date: string; title: string }) {
  const [w] = await db.insert(workouts).values({ userId, date: input.date, title: input.title }).returning();
  return w;
}

/** Entrenamiento sin terminar de ese día (el que más series tiene), para continuarlo en vez de crear otro vacío. */
export async function openWorkoutOn(db: DB, userId: string, date: string) {
  const n = sql<number>`count(${sets.id})::int`;
  const [w] = await db.select({ id: workouts.id, routineDayId: workouts.routineDayId, title: workouts.title, n }).from(workouts)
    .leftJoin(sets, eq(sets.workoutId, workouts.id))
    .where(and(eq(workouts.userId, userId), eq(workouts.date, date), isNull(workouts.finishedAt)))
    .groupBy(workouts.id).orderBy(desc(n), desc(workouts.id)).limit(1);
  return w ?? null;
}

/** «Empezar entrenamiento»: si ya hay uno sin terminar ese día, se sigue con ese. */
export async function startWorkout(db: DB, userId: string, input: { date: string; title: string }) {
  const open = await openWorkoutOn(db, userId, input.date);
  if (open) return { id: open.id };
  return createWorkout(db, userId, input);
}

export async function updateWorkout(db: DB, userId: string, id: number, patch: { date?: string; title?: string; notes?: string }) {
  await getOwnedWorkout(db, userId, id);
  const [w] = await db.update(workouts).set(patch).where(eq(workouts.id, id)).returning();
  return w;
}

export async function deleteWorkout(db: DB, userId: string, id: number) {
  await getOwnedWorkout(db, userId, id);
  await db.delete(workouts).where(eq(workouts.id, id));
}

export type SetRow = { id: number; exerciseId: number; exerciseName: string; muscle: string; weight: number; reps: number; rpe: number | null; e1rm: number; isRecord: boolean; restSec: number | null };

/** Entrenamiento con sus series, agrupadas por ejercicio y con los récords marcados. */
export async function getWorkoutDetail(db: DB, userId: string, id: number) {
  const workout = await getOwnedWorkout(db, userId, id);
  const rows = await db.select({
    id: sets.id, exerciseId: sets.exerciseId, exerciseName: exercises.name, muscle: exercises.muscle,
    weight: sets.weight, reps: sets.reps, rpe: sets.rpe, createdAt: sets.createdAt,
  }).from(sets).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(eq(sets.workoutId, id)).orderBy(asc(sets.id));

  const recordIds = await recordSetIds(db, userId, [...new Set(rows.map((r) => r.exerciseId))]);
  const groups: { exerciseId: number; name: string; muscle: string; sets: SetRow[] }[] = [];
  rows.forEach((r, i) => {
    let g = groups.find((x) => x.exerciseId === r.exerciseId);
    if (!g) { g = { exerciseId: r.exerciseId, name: r.exerciseName, muscle: r.muscle, sets: [] }; groups.push(g); }
    // descanso: tiempo desde la serie anterior del entrenamiento (si es razonable: entre 5 s y 15 min)
    const gap = i > 0 ? Math.round((r.createdAt.getTime() - rows[i - 1].createdAt.getTime()) / 1000) : null;
    const { createdAt: _c, ...rest } = r;
    g.sets.push({ ...rest, e1rm: e1rm(r.weight, r.reps), isRecord: recordIds.has(r.id), restSec: gap != null && gap >= 5 && gap <= 900 ? gap : null });
  });
  const volume = round1(rows.reduce((s, r) => s + r.weight * r.reps, 0));
  return { workout, groups, totals: { sets: rows.length, volume, exercises: groups.length } };
}

/** Todas las series del usuario para esos ejercicios, con fecha, para calcular récords. */
async function userSetsFor(db: DB, userId: string, exerciseIds: number[]): Promise<(SetLike & { exerciseId: number })[]> {
  if (!exerciseIds.length) return [];
  return db.select({ id: sets.id, weight: sets.weight, reps: sets.reps, date: workouts.date, workoutId: sets.workoutId, exerciseId: sets.exerciseId })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(workouts.userId, userId), inArray(sets.exerciseId, exerciseIds)));
}

async function recordSetIds(db: DB, userId: string, exerciseIds: number[]) {
  const all = await userSetsFor(db, userId, exerciseIds);
  const ids = new Set<number>();
  for (const exId of exerciseIds) {
    for (const s of markRecords(all.filter((x) => x.exerciseId === exId))) if (s.isRecord) ids.add(s.id);
  }
  return ids;
}

export async function addSet(db: DB, userId: string, workoutId: number, input: { exerciseId: number; weight: number; reps: number; rpe: number | null }) {
  await getOwnedWorkout(db, userId, workoutId);
  await assertExerciseVisible(db, userId, input.exerciseId);
  const [row] = await db.insert(sets).values({ workoutId, ...input }).returning();
  const records = await recordSetIds(db, userId, [input.exerciseId]);
  return { ...row, e1rm: e1rm(row.weight, row.reps), isRecord: records.has(row.id) };
}

export async function deleteSet(db: DB, userId: string, setId: number) {
  const [row] = await db.select({ id: sets.id }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(sets.id, setId), eq(workouts.userId, userId))).limit(1);
  if (!row) throw new HttpError(404, 'Serie no encontrada');
  await db.delete(sets).where(eq(sets.id, setId));
}

/** Historial: entrenamientos con número de series, volumen y ejercicios. */
export async function listWorkouts(db: DB, userId: string, limit = 100) {
  const ws = await db.select().from(workouts).where(eq(workouts.userId, userId))
    .orderBy(desc(workouts.date), desc(workouts.id)).limit(limit);
  if (!ws.length) return [];
  const rows = await db.select({ workoutId: sets.workoutId, weight: sets.weight, reps: sets.reps, name: exercises.name })
    .from(sets).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(inArray(sets.workoutId, ws.map((w) => w.id)));
  return ws.map((w) => {
    const mine = rows.filter((r) => r.workoutId === w.id);
    return {
      ...w,
      setCount: mine.length,
      volume: round1(mine.reduce((s, r) => s + r.weight * r.reps, 0)),
      exerciseNames: [...new Set(mine.map((r) => r.name))],
    };
  });
}

// ---------- Progreso ----------

export async function exerciseProgress(db: DB, userId: string, exerciseId: number) {
  await assertExerciseVisible(db, userId, exerciseId);
  const all = await userSetsFor(db, userId, [exerciseId]);
  const points = progressByDay(all);
  const marked = markRecords(all);
  const best = marked.reduce<(typeof marked)[number] | null>((b, s) => (!b || s.e1rm > b.e1rm ? s : b), null);
  return {
    points,
    best: best ? { weight: best.weight, reps: best.reps, e1rm: best.e1rm, date: best.date } : null,
    recordCount: marked.filter((s) => s.isRecord).length,
    sessionCount: points.length,
  };
}

/** Resumen para la portada de la app. */
export async function dashboard(db: DB, userId: string, today: string) {
  const ws = await db.select({ id: workouts.id, date: workouts.date }).from(workouts).where(eq(workouts.userId, userId));
  const dates = ws.map((w) => w.date);
  const since = shiftDate(today, -27);
  const last28 = ws.filter((w) => w.date >= since);
  const vol = last28.length
    ? await db.select({ v: sql<number>`coalesce(sum(${sets.weight} * ${sets.reps}), 0)` }).from(sets)
      .where(inArray(sets.workoutId, last28.map((w) => w.id)))
    : [{ v: 0 }];

  // series por grupo muscular en los últimos 28 días
  const muscles = last28.length
    ? await db.select({ muscle: exercises.muscle, n: sql<number>`count(*)::int` }).from(sets)
      .innerJoin(exercises, eq(exercises.id, sets.exerciseId))
      .where(inArray(sets.workoutId, last28.map((w) => w.id)))
      .groupBy(exercises.muscle).orderBy(desc(sql`count(*)`))
    : [];

  // entrenamientos por semana, últimas 8 semanas
  const weeks: { start: string; count: number }[] = [];
  const monday = shiftDate(today, -((new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7));
  for (let i = 7; i >= 0; i--) {
    const start = shiftDate(monday, -7 * i);
    const end = shiftDate(start, 6);
    weeks.push({ start, count: dates.filter((d) => d >= start && d <= end).length });
  }

  return {
    totalWorkouts: ws.length,
    last28Workouts: last28.length,
    last28Volume: round1(Number(vol[0]?.v ?? 0)),
    streakWeeks: weekStreak(dates, today),
    muscles: muscles.map((m) => ({ muscle: m.muscle, sets: Number(m.n) })),
    weeks,
  };
}

export function shiftDate(iso: string, days: number) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Fecha de hoy en España (la app está pensada para usarse aquí). */
export function todayMadrid() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}

/** Última serie registrada de cada ejercicio fuera de este entrenamiento, para proponer peso y reps. */
export async function lastSetsByExercise(db: DB, userId: string, excludeWorkoutId: number) {
  const rows = await db.select({ exerciseId: sets.exerciseId, weight: sets.weight, reps: sets.reps, date: workouts.date, id: sets.id })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(workouts.userId, userId), sql`${workouts.id} <> ${excludeWorkoutId}`))
    .orderBy(desc(workouts.date), desc(sets.id));
  const out: Record<number, { weight: number; reps: number; date: string }> = {};
  for (const r of rows) if (!out[r.exerciseId]) out[r.exerciseId] = { weight: r.weight, reps: r.reps, date: r.date };
  return out;
}
