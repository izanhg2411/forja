import { and, asc, eq, gte, lte } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, prGoals, sets, workouts } from '@/db/schema';
import { e1rm } from './calc';
import { HttpError, shiftDate } from './data';
import { getRoutine, weekdayOf } from './routine';

type Day = { weekday: number; items: { exerciseId: number }[] };
const WD = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/**
 * Día lógico para intentar un PR: desde `from`, el primer día en que ese ejercicio va lo más arriba posible
 * en tu rutina (ideal: el primero, con las fuerzas enteras). Sin él en la rutina: el siguiente día de entreno.
 */
export function pickDay(days: Day[], exerciseId: number, from: string): { date: string; reason: string } {
  const pos = new Map<number, number>();
  for (const d of days) { const i = d.items.findIndex((x) => x.exerciseId === exerciseId); if (i >= 0) pos.set(d.weekday, i); }
  const window = Array.from({ length: 14 }, (_, k) => shiftDate(from, k));
  if (pos.size) {
    const best = Math.min(...pos.values());
    const date = window.find((dt) => pos.get(weekdayOf(dt)) === best)!;
    return { date, reason: best === 0 ? `${WD[weekdayOf(date) - 1]}: es tu primer ejercicio` : `${WD[weekdayOf(date) - 1]}: va el ${best + 1}.º en tu rutina` };
  }
  const training = new Set(days.filter((d) => d.items.length).map((d) => d.weekday));
  const date = window.find((dt) => training.has(weekdayOf(dt)));
  return date ? { date, reason: `${WD[weekdayOf(date) - 1]}: día de entreno (este ejercicio no está en tu rutina)` } : { date: from, reason: '' };
}

export type GoalStatus = 'done' | 'today' | 'pending' | 'missed';

/** Objetivos con su estado: conseguido si alguna serie desde que lo creaste hasta ese día llega a su 1RM estimado. */
export async function listGoals(db: DB, userId: string, today: string, range?: { from: string; to: string }) {
  const rows = await db.select({ id: prGoals.id, exerciseId: prGoals.exerciseId, name: exercises.name, date: prGoals.date, weight: prGoals.weight, reps: prGoals.reps, createdOn: prGoals.createdOn })
    .from(prGoals).innerJoin(exercises, eq(exercises.id, prGoals.exerciseId))
    .where(and(eq(prGoals.userId, userId), range ? gte(prGoals.date, range.from) : undefined, range ? lte(prGoals.date, range.to) : undefined))
    .orderBy(asc(prGoals.date));
  return Promise.all(rows.map(async (g) => {
    const done = (await db.select({ w: sets.weight, r: sets.reps }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
      .where(and(eq(workouts.userId, userId), eq(sets.exerciseId, g.exerciseId), gte(workouts.date, g.createdOn), lte(workouts.date, g.date))))
      .some((s) => s.r > 0 && e1rm(s.w, s.r) >= e1rm(g.weight, g.reps) - 0.01);
    const status: GoalStatus = done ? 'done' : g.date === today ? 'today' : g.date > today ? 'pending' : 'missed';
    return { ...g, status };
  }));
}

export async function createGoal(db: DB, userId: string, today: string, input: { exerciseId: number; weight: number; reps: number; date?: string | null; after?: string | null }) {
  let date = input.date ?? null, reason = '';
  if (!date) {
    const r = await getRoutine(db, userId);
    const from = input.after && input.after > today ? input.after : shiftDate(today, 1);
    ({ date, reason } = pickDay(r?.days ?? [], input.exerciseId, from));
  }
  if (date < today) throw new HttpError(400, 'Elige hoy o un día futuro');
  const [g] = await db.insert(prGoals).values({ userId, exerciseId: input.exerciseId, date, weight: input.weight, reps: input.reps, createdOn: today }).returning();
  return { goal: g, reason };
}

export async function deleteGoal(db: DB, userId: string, id: number) {
  await db.delete(prGoals).where(and(eq(prGoals.id, id), eq(prGoals.userId, userId)));
}
