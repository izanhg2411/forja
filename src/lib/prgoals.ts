import { and, asc, eq, gte, lte } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, prGoals, sets, workouts } from '@/db/schema';
import { e1rm } from './calc';
import { HttpError, shiftDate } from './data';
import { getRoutine, weekdayOf } from './routine';
import { loadCoach } from './coach';
import { increment } from './increment';
import { bestPerExercise } from './profile';

type Day = { weekday: number; items: { exerciseId: number }[] };
export type WarmStep = { weight: number; reps: number; label?: string };

/**
 * Series de aproximación para llegar caliente pero sin fatiga a un intento de PR.
 * Pocas repeticiones (≤ 3) → más escalones y singles cerca del peso; muchas (≥ 7) → menos escalones.
 * Barra: redondeo a 2,5 kg y mínimo 20 kg (la barra); mancuernas: de 2 en 2 kg.
 */
export function warmup(weight: number, reps: number, equipment = 'Barra'): WarmStep[] {
  const bar = /^barra/i.test(equipment);
  const step = increment(equipment, weight) || 2.5, min = bar ? 20 : step; // poleas 5, mancuernas 2, barra 2,5
  // 1-3 reps: subir hasta singles cerca del peso (intento de máximo). 4-5: algo menos.
  // 6 o más: solo 2 series ligeras; el intento es tu primera serie efectiva (no gastar fuerzas en aproximaciones).
  const plan: [number, number][] = reps <= 3 ? [[0.4, 10], [0.6, 5], [0.75, 3], [0.85, 1], [0.93, 1]]
    : reps <= 5 ? [[0.4, 10], [0.6, 5], [0.75, 3], [0.87, 1]]
    : [[0.5, 10], [0.7, 5]];
  const out: WarmStep[] = [];
  for (const [pct, r] of plan) {
    const w = Math.max(min, Math.round((weight * pct) / step) * step);
    if (w >= weight || out.some((s) => s.weight === w)) continue;
    out.push({ weight: w, reps: r, ...(bar && w === 20 ? { label: 'solo la barra' } : {}) });
  }
  return out;
}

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
  const rows = await db.select({ id: prGoals.id, exerciseId: prGoals.exerciseId, name: exercises.name, equipment: exercises.equipment, date: prGoals.date, weight: prGoals.weight, reps: prGoals.reps, createdOn: prGoals.createdOn })
    .from(prGoals).innerJoin(exercises, eq(exercises.id, prGoals.exerciseId))
    .where(and(eq(prGoals.userId, userId), range ? gte(prGoals.date, range.from) : undefined, range ? lte(prGoals.date, range.to) : undefined))
    .orderBy(asc(prGoals.date));
  return Promise.all(rows.map(async (g) => {
    const done = (await db.select({ w: sets.weight, r: sets.reps }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
      .where(and(eq(workouts.userId, userId), eq(sets.exerciseId, g.exerciseId), gte(workouts.date, g.createdOn), lte(workouts.date, g.date))))
      .some((s) => s.r > 0 && e1rm(s.w, s.r) >= e1rm(g.weight, g.reps) - 0.01);
    const status: GoalStatus = done ? 'done' : g.date === today ? 'today' : g.date > today ? 'pending' : 'missed';
    return { ...g, status, auto: false as boolean, rank: null as null | { label: string; color: string; muscle: string } };
  }));
}

/** El siguiente peso real por encima de `w` con ese material (poleas de 5 en 5, mancuernas de 2 en 2, barra de 2,5 en 2,5). */
export function nextWeight(w: number, equipment: string) {
  const step = increment(equipment, w) || 2.5;
  return Math.round((Math.floor(w / step + 1e-9) + 1) * step * 100) / 100;
}

type AutoGoal = {
  id: number; exerciseId: number; name: string; equipment: string; date: string; weight: number; reps: number; createdOn: string;
  status: GoalStatus; auto: boolean; rank: null | { label: string; color: string; muscle: string }; note?: string;
};

/**
 * Objetivos automáticos (no se guardan, se recalculan con tus datos):
 *  1. Subidas de rango con fecha del coach (hasta 3).
 *  2. Intentos de PR de tus ejercicios principales (1.º o 2.º del día en tu rutina): tu mejor marca + un incremento
 *     del material (poleas 5 kg, mancuernas 2 kg, barra 2,5 kg).
 * Cada uno en su día lógico y como mucho un intento por día. Si ya tienes uno tuyo de ese ejercicio, manda el tuyo.
 */
export async function autoGoals(db: DB, userId: string, today: string): Promise<AutoGoal[]> {
  const [coach, routine, mine, bests] = await Promise.all([loadCoach(db, userId, today), getRoutine(db, userId), listGoals(db, userId, today), bestPerExercise(db, userId)]);
  const days = routine?.days ?? [];
  const live = mine.filter((g) => g.status !== 'missed');
  const taken = new Set(live.map((g) => g.exerciseId));
  const busy = new Set(live.map((g) => g.date));
  const tomorrow = shiftDate(today, 1);
  const place = (exerciseId: number, from: string) => {
    let d = pickDay(days, exerciseId, from);
    for (let i = 0; i < 8 && busy.has(d.date); i++) d = pickDay(days, exerciseId, shiftDate(d.date, 1));
    busy.add(d.date);
    return d.date;
  };
  const out: AutoGoal[] = [];
  for (const u of coach.report.ups.filter((u) => u.eta && !u.bodyweight && !taken.has(u.exerciseId)).slice(0, 3)) {
    taken.add(u.exerciseId);
    const best = bests.find((b) => b.exerciseId === u.exerciseId);
    out.push({ id: -(out.length + 1), exerciseId: u.exerciseId, name: u.exercise, equipment: best?.equipment ?? '', date: place(u.exerciseId, u.eta! > today ? u.eta! : tomorrow),
      weight: u.target.weight, reps: u.target.reps, createdOn: today, status: 'pending', auto: true, rank: { label: u.to.label, color: u.to.color, muscle: u.muscle } });
  }
  // ejercicios principales: los que van 1.º o 2.º en algún día (primero los que van 1.º)
  const main = [...new Map(days.flatMap((d) => d.items.slice(0, 2).map((it, pos) => [it.exerciseId, pos] as const)).sort((a, b) => a[1] - b[1]).reverse()).entries()]
    .sort((a, b) => a[1] - b[1]).map(([id]) => id);
  for (const id of main) {
    if (out.length >= 8 || taken.has(id)) continue;
    const best = bests.find((b) => b.exerciseId === id);
    if (!best || best.equipment === 'Peso corporal' || best.reps > 12) continue;
    taken.add(id);
    out.push({ id: -(out.length + 1), exerciseId: id, name: best.name, equipment: best.equipment, date: place(id, tomorrow),
      weight: nextWeight(best.weight, best.equipment), reps: best.reps, createdOn: today, status: 'pending', auto: true, rank: null,
      note: `Superar tu mejor marca: ${String(best.weight).replace('.', ',')} kg × ${best.reps}` });
  }
  return out.map((g) => ({ ...g, status: g.date === today ? 'today' : 'pending' }));
}

/** Tus objetivos + los automáticos, por fecha. */
export async function allGoals(db: DB, userId: string, today: string) {
  const [mine, auto] = await Promise.all([listGoals(db, userId, today), autoGoals(db, userId, today)]);
  return [...mine, ...auto].sort((a, b) => a.date.localeCompare(b.date));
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
