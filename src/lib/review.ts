import { and, desc, eq, gt, inArray, lte, ne, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, routineDays, routineItems, routines, sets, workouts, type WorkoutReview } from '@/db/schema';
import { e1rm } from './calc';
import { getOwnedWorkout, getWorkoutDetail } from './data';
import { goalsFor, lastSessions, type Goal } from './goals';
import { findSubstitutes } from './substitute';

const fmt = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type DoneExercise = { exerciseId: number; name: string; muscle?: string; sets: [number, number][]; records: number };
export type ReviewInput = {
  plan: Goal[] | null; // objetivos del día de la rutina (si sale de la rutina)
  done: DoneExercise[];
  previousBest: Map<number, { e1rm: number; topWeight: number }>; // última sesión de cada ejercicio
  averageSets: number | null; // media de series de sus últimos entrenamientos (sin rutina)
  allTimeTop?: Map<number, number>; // el peso más alto que habías levantado nunca en cada ejercicio (antes de hoy)
};

/**
 * Lo mejor del día en 1RM estimado, teniendo en cuenta el cansancio: una serie hecha justo después de otras
 * series duras del mismo ejercicio (con un peso parecido o mayor) cuesta más de lo que dice la fórmula.
 * Cada serie dura previa suma un 2,5 % (máximo un 7,5 %). Así, 38 × 6 después de 36 × 8 cuenta más que 38 × 6 en fresco.
 */
export function sessionBest(sets: [number, number][]) {
  let best = 0;
  sets.forEach(([w, r], i) => {
    const hardBefore = sets.slice(0, i).filter(([pw, pr]) => pw >= w * 0.9 && pr >= 3).length;
    best = Math.max(best, e1rm(w, r) * (1 + 0.025 * Math.min(3, hardBefore)));
  });
  return best;
}

/**
 * Nota del 1 al 10:
 *  - Cumplimiento (hasta 4): series hechas frente a las del plan (o frente a tu media, sin rutina).
 *  - Progreso (hasta 4): mejor 1RM estimado de cada ejercicio frente a la última vez (igual ≈ 3,2; +2 % o más = 4).
 *  - Objetivos y récords (hasta 2): ejercicios en los que llegas al peso y repeticiones sugeridos, y récords.
 */
export function computeReview({ plan, done, previousBest, averageSets, allTimeTop }: ReviewInput): WorkoutReview {
  const good: string[] = [], missing: string[] = [];
  const doneMap = new Map(done.map((d) => [d.exerciseId, d]));
  const totalSets = done.reduce((n, d) => n + d.sets.length, 0);
  // máquina ocupada: otro ejercicio del mismo músculo cuenta en lugar del planeado
  const subs = findSubstitutes((plan ?? []).map((g) => ({ exerciseId: g.exerciseId, muscle: g.muscle ?? '' })).filter((g) => g.muscle),
    done.map((d) => ({ exerciseId: d.exerciseId, muscle: d.muscle ?? '', sets: d.sets.length })));
  const forPlan = (g: Goal) => doneMap.get(subs.get(g.exerciseId) ?? g.exerciseId);
  for (const [from, to] of subs) {
    const g = plan!.find((x) => x.exerciseId === from)!;
    good.push(`Has cambiado ${g.name} por ${doneMap.get(to)!.name}: cuenta para el plan.`);
  }

  // 1) cumplimiento
  let completion: number;
  if (plan && plan.length) {
    const planned = plan.reduce((n, g) => n + g.sets, 0);
    const got = plan.reduce((n, g) => n + Math.min(g.sets, forPlan(g)?.sets.length ?? 0), 0);
    completion = planned ? got / planned : 0;
    for (const g of plan) {
      const n = forPlan(g)?.sets.length ?? 0;
      if (n === 0) missing.push(`Te faltó ${g.name} (${g.sets} series).`);
      else if (n < g.sets) missing.push(`En ${g.name} hiciste ${n} de ${g.sets} series.`);
    }
    if (completion >= 1) good.push('Has completado todas las series del plan.');
  } else {
    const ref = Math.max(averageSets ?? 12, 8);
    completion = clamp(totalSets / ref, 0, 1);
    if (totalSets < ref * 0.7) missing.push(`Has hecho ${totalSets} series; sueles hacer unas ${Math.round(ref)}.`);
  }

  // 2) progreso frente a la última vez
  // Un ejercicio en el que hoy has mejorado (récord, peso máximo de siempre o más 1RM que la última vez)
  // nunca sale en «lo que ha faltado» por cosas que contradicen esa mejora.
  const improved = new Set<number>();
  const weightPR = new Map<number, { before: number; now: number; reps: number }>();
  const prog: number[] = [];
  // quejas de rendimiento por ejercicio: al final sale como mucho una por ejercicio (la más útil)
  const weaker = new Map<number, string>(), objectiveMiss = new Map<number, string>(), tooHeavy = new Map<number, string>(), objectiveHit = new Set<number>();
  for (const d of done) {
    if (!d.sets.length) continue;
    const today = sessionBest(d.sets);
    const topToday = Math.max(...d.sets.map(([w]) => w));
    const before = allTimeTop?.get(d.exerciseId) ?? 0;
    if (before > 0 && topToday > before) {
      weightPR.set(d.exerciseId, { before, now: topToday, reps: Math.max(...d.sets.filter(([w]) => w === topToday).map(([, r]) => r)) });
      improved.add(d.exerciseId);
    }
    if (d.records > 0) improved.add(d.exerciseId);
    const prev = previousBest.get(d.exerciseId);
    if (!prev || prev.e1rm <= 0) { prog.push(0.75); continue; }
    const ratio = today / prev.e1rm;
    // con un peso que no habías movido nunca, el progreso cuenta al menos como «igual o mejor»
    prog.push(Math.max(clamp((ratio - 0.92) / 0.1, 0, 1), weightPR.has(d.exerciseId) ? 0.85 : 0));
    if (ratio >= 1.02) improved.add(d.exerciseId);
    if (ratio >= 1.02 && topToday > prev.topWeight) good.push(`Has subido en ${d.name}: ${fmt(prev.topWeight)} → ${fmt(topToday)} kg.`);
    else if (ratio >= 1.02) good.push(`Más repeticiones que la última vez en ${d.name}.`);
    else if (ratio < 0.95 && topToday <= prev.topWeight && !improved.has(d.exerciseId)) {
      weaker.set(d.exerciseId, topToday < prev.topWeight
        ? `En ${d.name} has rendido menos que la última vez (${fmt(prev.topWeight)} → ${fmt(topToday)} kg).`
        : `En ${d.name} has rendido menos que la última vez (1RM estimado ${fmt(prev.e1rm)} → ${fmt(Math.round(today * 10) / 10)} kg).`);
    }
  }
  for (const [id, p] of weightPR) {
    const d = doneMap.get(id)!;
    good.push(`Peso máximo de siempre en ${d.name}: ${fmt(p.now)} kg × ${p.reps} (antes nunca pasaste de ${fmt(p.before)} kg). 💪`);
  }
  const progress = prog.length ? prog.reduce((a, b) => a + b, 0) / prog.length : 0;

  // 3) objetivos y récords
  let hits = 0, withTarget = 0;
  for (const g of plan ?? []) {
    const s = g.suggestion;
    const d = doneMap.get(g.exerciseId); // los objetivos de peso son de esa máquina: con un sustituto no se comparan
    if (!s || s.reason === 'primera' || !d) continue;
    withTarget++;
    // cumplido si alguna serie llega al objetivo o lo supera en 1RM estimado (75 × 8 vale por 70 × 9), contando el cansancio
    if (d.sets.some(([w, r]) => w >= s.weight && r >= s.reps) || (s.weight > 0 && sessionBest(d.sets) >= e1rm(s.weight, s.reps))) { hits++; objectiveHit.add(g.exerciseId); good.push(`Objetivo cumplido en ${g.name} (${s.weight > 0 ? `${fmt(s.weight)} kg × ` : ''}${s.reps}).`); }
    else if (weightPR.has(g.exerciseId)) hits += 0.5; // has ido a por más peso del que nunca habías movido: no es un fallo
    else {
      const best = d.sets.reduce((a, b) => (e1rm(b[0], b[1]) > e1rm(a[0], a[1]) ? b : a));
      objectiveMiss.set(g.exerciseId, `Objetivo de ${g.name}: ${s.weight > 0 ? `${fmt(s.weight)} kg × ` : ''}${s.reps} (llegaste a ${best[0] > 0 ? `${fmt(best[0])} × ` : ''}${best[1]}).`);
    }
    // «demasiado peso» solo si NINGUNA serie llega al mínimo del rango y además no has mejorado:
    // una serie pesada por debajo del rango después de otras dentro del rango es ir a por más, no un error
    if (g.range && d.sets.length && d.sets.every(([, r]) => r < g.range!.low) && !improved.has(g.exerciseId)) {
      tooHeavy.set(g.exerciseId, `En ${g.name} ninguna serie llegó a ${g.range.low} repeticiones: la próxima vez baja un poco el peso para entrar en el rango.`);
    }
  }
  for (const d of done) {
    if (improved.has(d.exerciseId)) { const m = objectiveMiss.get(d.exerciseId); if (m) missing.push(m); continue; } // has mejorado: solo el objetivo, si faltó
    if (objectiveHit.has(d.exerciseId)) continue; // has hecho lo que tocaba: nada que reprochar
    // una sola línea por ejercicio: el objetivo que faltó, con la pista de por qué
    const obj = objectiveMiss.get(d.exerciseId);
    if (obj && weaker.has(d.exerciseId)) missing.push(obj.replace(/\)\.$/, ', menos que la última vez).'));
    else if (obj && tooHeavy.has(d.exerciseId)) missing.push(`${obj} ${tooHeavy.get(d.exerciseId)!.replace(/^En .+? ninguna/, 'Ninguna')}`);
    else { const m = obj ?? weaker.get(d.exerciseId) ?? tooHeavy.get(d.exerciseId); if (m) missing.push(m); }
  }
  const records = done.reduce((n, d) => n + d.records, 0);
  const prNames = done.filter((d) => d.records > 0).map((d) => d.name);
  if (records) good.unshift(`${records === 1 ? 'Récord' : `${records} récords`} en ${prNames.join(', ')}. 🏆`);
  const newTops = [...weightPR.keys()].filter((id) => !doneMap.get(id)!.records).length; // un peso máximo nuevo cuenta como un récord
  const bonus = clamp((withTarget ? 1.4 * (hits / withTarget) : 0.8) + Math.min(2, records + newTops) * 0.3, 0, 2);

  const parts = [
    { label: plan?.length ? 'Plan cumplido' : 'Volumen de series', points: Math.round(completion * 4 * 10) / 10, max: 4 },
    { label: 'Progreso frente a la última vez', points: Math.round(progress * 4 * 10) / 10, max: 4 },
    { label: 'Objetivos y récords', points: Math.round(bonus * 10) / 10, max: 2 },
  ];
  const raw = completion * 4 + progress * 4 + bonus;
  const score = totalSets === 0 ? 1 : clamp(Math.round(raw), 1, 10);
  const headline = score >= 9 ? '¡Entrenamiento de diez!' : score >= 7 ? 'Muy buen entrenamiento' : score >= 5 ? 'Entrenamiento correcto' : score >= 3 ? 'Se puede apretar más' : 'Día flojo: el siguiente, a por todas';
  if (!good.length && totalSets) good.push('Has venido y has entrenado: eso ya suma a la racha.');
  return { score, headline, good: good.slice(0, 6), missing: missing.slice(0, 6), parts };
}

/** Objetivos del día de la rutina del que sale un entrenamiento. */
export async function goalsForWorkout(db: DB, userId: string, workoutId: number, routineDayId: number | null, date: string) {
  if (!routineDayId) return null;
  const items = await db.select({
    exerciseId: routineItems.exerciseId, name: exercises.name, equipment: exercises.equipment, muscle: exercises.muscle, sets: routineItems.sets, reps: routineItems.reps,
  }).from(routineItems).innerJoin(routineDays, eq(routineDays.id, routineItems.dayId)).innerJoin(routines, eq(routines.id, routineDays.routineId))
    .innerJoin(exercises, eq(exercises.id, routineItems.exerciseId))
    .where(and(eq(routineItems.dayId, routineDayId), eq(routines.userId, userId))).orderBy(routineItems.position, routineItems.id);
  if (!items.length) return null;
  return goalsFor(db, userId, items, date, workoutId);
}

/** Termina el entrenamiento: calcula la nota y la valoración y las guarda. Se puede repetir si añades series. */
export async function finishWorkout(db: DB, userId: string, workoutId: number) {
  const w = await getOwnedWorkout(db, userId, workoutId);
  const detail = await getWorkoutDetail(db, userId, workoutId);
  const plan = await goalsForWorkout(db, userId, workoutId, w.routineDayId, w.date);
  const ids = detail.groups.map((g) => g.exerciseId);
  const last = await lastSessions(db, userId, ids, w.date, workoutId);
  const previousBest = new Map([...last].map(([id, s]) => [id, { e1rm: Math.max(...s.sets.map(([a, b]) => e1rm(a, b))), topWeight: Math.max(...s.sets.map(([a]) => a)) }]));
  // el peso más alto de cada ejercicio en todos tus entrenamientos anteriores
  const tops = ids.length ? await db.select({ id: sets.exerciseId, top: sql<number>`max(${sets.weight})` }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(workouts.userId, userId), ne(workouts.id, workoutId), lte(workouts.date, w.date), inArray(sets.exerciseId, ids), gt(sets.reps, 0))).groupBy(sets.exerciseId) : [];
  const allTimeTop = new Map(tops.map((t) => [t.id, Number(t.top)]));
  const recent = await db.select({ n: sql<number>`count(${sets.id})::int` }).from(workouts).leftJoin(sets, eq(sets.workoutId, workouts.id))
    .where(and(eq(workouts.userId, userId), ne(workouts.id, workoutId))).groupBy(workouts.id).orderBy(desc(workouts.date)).limit(10);
  const withSets = recent.map((r) => Number(r.n)).filter((n) => n > 0);
  const review = computeReview({
    plan,
    done: detail.groups.map((g) => ({ exerciseId: g.exerciseId, name: g.name, muscle: g.muscle, sets: g.sets.map((s) => [s.weight, s.reps] as [number, number]), records: previousBest.has(g.exerciseId) ? g.sets.filter((s) => s.isRecord).length : 0 })),
    previousBest,
    averageSets: withSets.length ? withSets.reduce((a, b) => a + b, 0) / withSets.length : null,
    allTimeTop,
  });
  await db.update(workouts).set({ finishedAt: new Date(), score: review.score, review }).where(eq(workouts.id, workoutId));
  return review;
}
