import { and, asc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, routineDays, routineItems, routines, sets, workouts } from '@/db/schema';
import { HttpError, openWorkoutOn } from './data';

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;

/** 1 = lunes … 7 = domingo, para una fecha ISO. */
export function weekdayOf(iso: string) {
  return ((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7) + 1;
}

export type PlanItem = { id: number; exerciseId: number; name: string; muscle: string; equipment: string; sets: number; reps: string; position: number };
export type PlanDay = { id: number; weekday: number; label: string; title: string; items: PlanItem[] };

/** Crea la rutina (con sus 7 días vacíos) si el usuario aún no tiene. Devuelve su id. */
export async function ensureRoutine(db: DB, userId: string) {
  const [found] = await db.select({ id: routines.id }).from(routines).where(eq(routines.userId, userId)).limit(1);
  if (found) return found.id;
  const [r] = await db.insert(routines).values({ userId }).onConflictDoNothing().returning({ id: routines.id });
  const id = r?.id ?? (await db.select({ id: routines.id }).from(routines).where(eq(routines.userId, userId)).limit(1))[0].id;
  await db.insert(routineDays).values(WEEKDAYS.map((_, i) => ({ routineId: id, weekday: i + 1 }))).onConflictDoNothing();
  return id;
}

/** La semana completa del usuario (siempre 7 días; los vacíos son descanso). null si no tiene rutina. */
export async function getRoutine(db: DB, userId: string): Promise<{ id: number; name: string; days: PlanDay[] } | null> {
  const [r] = await db.select().from(routines).where(eq(routines.userId, userId)).limit(1);
  if (!r) return null;
  const days = await db.select().from(routineDays).where(eq(routineDays.routineId, r.id)).orderBy(asc(routineDays.weekday));
  const items = days.length
    ? await db.select({
      id: routineItems.id, dayId: routineItems.dayId, exerciseId: routineItems.exerciseId, position: routineItems.position,
      sets: routineItems.sets, reps: routineItems.reps, name: exercises.name, muscle: exercises.muscle, equipment: exercises.equipment,
    }).from(routineItems).innerJoin(exercises, eq(exercises.id, routineItems.exerciseId))
      .where(inArray(routineItems.dayId, days.map((d) => d.id))).orderBy(asc(routineItems.position), asc(routineItems.id))
    : [];
  return {
    id: r.id,
    name: r.name,
    days: days.map((d) => ({
      id: d.id, weekday: d.weekday, label: WEEKDAYS[d.weekday - 1], title: d.title,
      items: items.filter((i) => i.dayId === d.id).map(({ dayId: _d, ...i }) => i),
    })),
  };
}

async function ownedDay(db: DB, userId: string, weekday: number) {
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw new HttpError(400, 'Día no válido');
  const routineId = await ensureRoutine(db, userId);
  const [d] = await db.select().from(routineDays).where(and(eq(routineDays.routineId, routineId), eq(routineDays.weekday, weekday))).limit(1);
  return d;
}

async function ownedItem(db: DB, userId: string, itemId: number) {
  const [row] = await db.select({ id: routineItems.id, dayId: routineItems.dayId, position: routineItems.position })
    .from(routineItems).innerJoin(routineDays, eq(routineDays.id, routineItems.dayId)).innerJoin(routines, eq(routines.id, routineDays.routineId))
    .where(and(eq(routineItems.id, itemId), eq(routines.userId, userId))).limit(1);
  if (!row) throw new HttpError(404, 'Ejercicio de la rutina no encontrado');
  return row;
}

async function assertExerciseVisible(db: DB, userId: string, exerciseId: number) {
  const [ex] = await db.select({ id: exercises.id }).from(exercises)
    .where(and(eq(exercises.id, exerciseId), or(isNull(exercises.userId), eq(exercises.userId, userId)))).limit(1);
  if (!ex) throw new HttpError(404, 'Ese ejercicio no existe');
}

export async function setDayTitle(db: DB, userId: string, weekday: number, title: string) {
  const d = await ownedDay(db, userId, weekday);
  await db.update(routineDays).set({ title }).where(eq(routineDays.id, d.id));
}

export async function addRoutineItem(db: DB, userId: string, weekday: number, input: { exerciseId: number; sets: number; reps: string }) {
  const d = await ownedDay(db, userId, weekday);
  await assertExerciseVisible(db, userId, input.exerciseId);
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${routineItems.position}), -1)` }).from(routineItems).where(eq(routineItems.dayId, d.id));
  const [row] = await db.insert(routineItems).values({ dayId: d.id, ...input, position: Number(max) + 1 }).returning();
  return row;
}

export async function updateRoutineItem(db: DB, userId: string, itemId: number, patch: { sets?: number; reps?: string; move?: 'up' | 'down' }) {
  const item = await ownedItem(db, userId, itemId);
  if (patch.sets !== undefined || patch.reps !== undefined) {
    await db.update(routineItems).set({ ...(patch.sets !== undefined && { sets: patch.sets }), ...(patch.reps !== undefined && { reps: patch.reps }) })
      .where(eq(routineItems.id, itemId));
  }
  if (patch.move) {
    const siblings = await db.select({ id: routineItems.id }).from(routineItems).where(eq(routineItems.dayId, item.dayId))
      .orderBy(asc(routineItems.position), asc(routineItems.id));
    const ids = siblings.map((s) => s.id);
    const i = ids.indexOf(itemId), j = patch.move === 'up' ? i - 1 : i + 1;
    if (j >= 0 && j < ids.length) {
      [ids[i], ids[j]] = [ids[j], ids[i]];
      // reescribe las posiciones 0..n para que el orden quede limpio
      for (const [pos, id] of ids.entries()) await db.update(routineItems).set({ position: pos }).where(eq(routineItems.id, id));
    }
  }
}

export async function removeRoutineItem(db: DB, userId: string, itemId: number) {
  await ownedItem(db, userId, itemId);
  await db.delete(routineItems).where(eq(routineItems.id, itemId));
}

/** Copia el título y los ejercicios de un día en otro (sustituye lo que tuviera). */
export async function copyDay(db: DB, userId: string, fromWeekday: number, toWeekday: number) {
  if (fromWeekday === toWeekday) throw new HttpError(400, 'Elige otro día');
  const from = await ownedDay(db, userId, fromWeekday);
  const to = await ownedDay(db, userId, toWeekday);
  const items = await db.select().from(routineItems).where(eq(routineItems.dayId, from.id)).orderBy(asc(routineItems.position));
  await db.delete(routineItems).where(eq(routineItems.dayId, to.id));
  await db.update(routineDays).set({ title: from.title }).where(eq(routineDays.id, to.id));
  if (items.length) {
    await db.insert(routineItems).values(items.map((i) => ({ dayId: to.id, exerciseId: i.exerciseId, position: i.position, sets: i.sets, reps: i.reps })));
  }
}

export async function clearDay(db: DB, userId: string, weekday: number) {
  const d = await ownedDay(db, userId, weekday);
  await db.delete(routineItems).where(eq(routineItems.dayId, d.id));
  await db.update(routineDays).set({ title: '' }).where(eq(routineDays.id, d.id));
}

/** Empieza un entrenamiento a partir de un día de la rutina (o abre el que ya exista ese día con ese plan). */
export async function startFromRoutine(db: DB, userId: string, weekday: number, date: string) {
  const d = await ownedDay(db, userId, weekday);
  const [already] = await db.select({ id: workouts.id }).from(workouts)
    .where(and(eq(workouts.userId, userId), eq(workouts.date, date), eq(workouts.routineDayId, d.id))).limit(1);
  if (already) return already;
  // si ya habías empezado un entrenamiento libre ese día, se convierte en este día de la rutina
  const open = await openWorkoutOn(db, userId, date);
  if (open && !open.routineDayId) {
    await db.update(workouts).set({ routineDayId: d.id, ...(open.title ? {} : { title: d.title || WEEKDAYS[weekday - 1] }) }).where(eq(workouts.id, open.id));
    return { id: open.id };
  }
  const [w] = await db.insert(workouts).values({ userId, date, title: d.title || WEEKDAYS[weekday - 1], routineDayId: d.id }).returning({ id: workouts.id });
  return w;
}

/** Plan del entrenamiento: ejercicios del día de la rutina con las series ya hechas de cada uno. */
export async function planForWorkout(db: DB, userId: string, workoutId: number, routineDayId: number | null) {
  if (!routineDayId) return null;
  const [day] = await db.select({ id: routineDays.id, weekday: routineDays.weekday, title: routineDays.title })
    .from(routineDays).innerJoin(routines, eq(routines.id, routineDays.routineId))
    .where(and(eq(routineDays.id, routineDayId), eq(routines.userId, userId))).limit(1);
  if (!day) return null;
  const items = await db.select({ id: routineItems.id, exerciseId: routineItems.exerciseId, name: exercises.name, muscle: exercises.muscle, sets: routineItems.sets, reps: routineItems.reps })
    .from(routineItems).innerJoin(exercises, eq(exercises.id, routineItems.exerciseId))
    .where(eq(routineItems.dayId, day.id)).orderBy(asc(routineItems.position), asc(routineItems.id));
  const done = await db.select({ exerciseId: sets.exerciseId, n: sql<number>`count(*)::int` }).from(sets)
    .where(eq(sets.workoutId, workoutId)).groupBy(sets.exerciseId);
  const doneMap = new Map(done.map((d) => [d.exerciseId, Number(d.n)]));
  return { title: day.title, label: WEEKDAYS[day.weekday - 1], items: items.map((i) => ({ ...i, done: doneMap.get(i.exerciseId) ?? 0 })) };
}

export type RoutineTemplate = { weekday: number; title: string; exercises: (string | { name: string; sets?: number; reps?: string })[] }[];

/** Rellena la rutina del usuario a partir de una plantilla con nombres de ejercicios del catálogo base. */
export async function applyTemplate(db: DB, userId: string, template: RoutineTemplate) {
  await ensureRoutine(db, userId);
  const names = template.flatMap((d) => d.exercises.map((x) => (typeof x === 'string' ? x : x.name)));
  const rows = await db.select({ id: exercises.id, name: exercises.name }).from(exercises)
    .where(and(isNull(exercises.userId), inArray(exercises.name, names)));
  const idOf = new Map(rows.map((r) => [r.name, r.id]));
  const missing = names.filter((n) => !idOf.has(n));
  if (missing.length) throw new Error('Ejercicios que no están en el catálogo: ' + missing.join(', '));
  for (const day of template) {
    await clearDay(db, userId, day.weekday);
    await setDayTitle(db, userId, day.weekday, day.title);
    for (const x of day.exercises) {
      const ex = typeof x === 'string' ? { name: x } : x;
      await addRoutineItem(db, userId, day.weekday, { exerciseId: idOf.get(ex.name)!, sets: ex.sets ?? 3, reps: ex.reps ?? '8-12' });
    }
  }
}

/**
 * Copia la rutina de un usuario a otro (sustituye la que tuviera).
 * Solo se copian ejercicios del catálogo base: los propios del origen no los puede ver el destino.
 */
export async function copyRoutineTo(db: DB, fromUserId: string, toUserId: string) {
  const src = await getRoutine(db, fromUserId);
  if (!src || !src.days.some((d) => d.items.length)) throw new HttpError(409, 'No tienes rutina que copiar');
  const base = new Set((await db.select({ id: exercises.id }).from(exercises).where(isNull(exercises.userId))).map((e) => e.id));
  let skipped = 0;
  await ensureRoutine(db, toUserId);
  for (const d of src.days) {
    await clearDay(db, toUserId, d.weekday);
    await setDayTitle(db, toUserId, d.weekday, d.title);
    for (const it of d.items) {
      if (!base.has(it.exerciseId)) { skipped++; continue; }
      await addRoutineItem(db, toUserId, d.weekday, { exerciseId: it.exerciseId, sets: it.sets, reps: it.reps });
    }
  }
  return { skipped };
}
