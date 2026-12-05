import { and, asc, eq, gte, lte, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { bodyWeights, exercises, sets, users, workouts } from '@/db/schema';
import { e1rm, round1 } from './calc';

/** Una serie con lo necesario para el resumen. */
export type WSet = { id: number; date: string; workoutId: number; exercise: string; muscle: string; weight: number; reps: number };

export type Period = { key: string; label: string; from: string; to: string; kind: 'year' | 'month' };

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** «2026» → el año entero; «2026-11» → noviembre. null si no es válido. */
export function parsePeriod(key: string): Period | null {
  const y = /^(\d{4})$/.exec(key);
  if (y) return { key, kind: 'year', label: key, from: `${key}-01-01`, to: `${key}-12-31` };
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!m) return null;
  const last = new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate();
  return { key, kind: 'month', label: `${MONTHS[+m[2] - 1]} ${m[1]}`, from: `${key}-01`, to: `${key}-${last}` };
}

/** Con cuántos objetos de la vida real se compara el peso movido (el primero que dé un número majo). */
export function equivalence(volumeKg: number) {
  const things = [
    { name: 'ballenas azules', one: 'ballena azul', kg: 150000, emoji: '🐋' },
    { name: 'elefantes', one: 'elefante', kg: 6000, emoji: '🐘' },
    { name: 'coches', one: 'coche', kg: 1500, emoji: '🚗' },
    { name: 'pianos de cola', one: 'piano de cola', kg: 400, emoji: '🎹' },
    { name: 'neveras', one: 'nevera', kg: 80, emoji: '🧊' },
  ];
  const t = things.find((x) => volumeKg / x.kg >= 3) ?? things[things.length - 1];
  const n = Math.round(volumeKg / t.kg);
  return { n, label: n === 1 ? t.one : t.name, emoji: t.emoji };
}

/**
 * Resumen de un periodo a partir de TODAS las series del usuario (las anteriores sirven
 * para saber qué es récord y cuánto has mejorado). Función pura, para probarla aislada.
 */
export function buildWrapped(all: WSet[], p: Period, trained: { id: number; date: string }[] = []) {
  const ordered = [...all].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const inP = ordered.filter((s) => s.date >= p.from && s.date <= p.to);
  // los entrenos cuentan todos: también los días sin series apuntadas o solo con peso corporal
  const tr = trained.filter((w) => w.date >= p.from && w.date <= p.to);
  const workoutIds = new Set([...inP.map((s) => s.workoutId), ...tr.map((w) => w.id)]);
  const dates = [...new Set([...inP.map((s) => s.date), ...tr.map((w) => w.date)])].sort();
  const volume = Math.round(inP.reduce((n, s) => n + s.weight * s.reps, 0));
  const reps = inP.reduce((n, s) => n + s.reps, 0);

  // récords: series del periodo que superan todo lo anterior de ese ejercicio (sin contar la primera vez que lo haces)
  const best = new Map<string, number>();
  const prs: { exercise: string; weight: number; reps: number; date: string; e1rm: number }[] = [];
  for (const s of ordered) {
    const v = e1rm(s.weight, s.reps), b = best.get(s.exercise);
    if (s.date >= p.from && s.date <= p.to && b != null && v > b) prs.push({ exercise: s.exercise, weight: s.weight, reps: s.reps, date: s.date, e1rm: v });
    if (b == null || v > b) best.set(s.exercise, v);
    if (s.date > p.to) break;
  }

  // ejercicio estrella (más sesiones) y músculo más trabajado (más series)
  const sessions = new Map<string, Set<number>>(), muscleSets = new Map<string, number>();
  for (const s of inP) {
    sessions.set(s.exercise, (sessions.get(s.exercise) ?? new Set()).add(s.workoutId));
    if (s.muscle !== 'Cuerpo completo') muscleSets.set(s.muscle, (muscleSets.get(s.muscle) ?? 0) + 1);
  }
  const top = [...sessions.entries()].sort((a, b) => b[1].size - a[1].size)[0];
  const topMuscle = [...muscleSets.entries()].sort((a, b) => b[1] - a[1])[0];

  // mayor avance en %: mejor 1RM del periodo frente a lo que tenías antes (o a tu primera sesión del periodo)
  let improvement: { exercise: string; from: number; to: number; pct: number } | null = null;
  for (const [ex, ws] of sessions) {
    if (ws.size < 2) continue;
    const before = ordered.filter((s) => s.exercise === ex && s.date < p.from);
    const during = inP.filter((s) => s.exercise === ex);
    const firstDay = during[0].date;
    const base = before.length ? Math.max(...before.map((s) => e1rm(s.weight, s.reps))) : Math.max(...during.filter((s) => s.date === firstDay).map((s) => e1rm(s.weight, s.reps)));
    const end = Math.max(...during.map((s) => e1rm(s.weight, s.reps)));
    if (base <= 0) continue;
    const pct = round1(((end - base) / base) * 100);
    if (pct > 0 && (!improvement || pct > improvement.pct)) improvement = { exercise: ex, from: base, to: end, pct };
  }

  // semanas seguidas entrenando (la mejor racha dentro del periodo)
  const weeks = [...new Set(dates.map(mondayOf))].sort();
  let bestWeeks = 0, run = 0, prev: number | null = null;
  for (const w of weeks) {
    run = prev != null && w - prev === 7 * DAY ? run + 1 : 1;
    bestWeeks = Math.max(bestWeeks, run); prev = w;
  }

  // día favorito
  const wd = new Array(7).fill(0);
  for (const d of dates) wd[new Date(d + 'T12:00:00Z').getUTCDay()]++;
  const fav = wd.indexOf(Math.max(...wd));

  return {
    period: p,
    workouts: workoutIds.size, days: dates.length, sets: inP.length, reps, volume,
    equivalence: equivalence(volume),
    topExercise: top ? { name: top[0], sessions: top[1].size } : null,
    topMuscle: topMuscle ? { name: topMuscle[0], sets: topMuscle[1] } : null,
    prs: prs.length,
    topPrs: [...prs].sort((a, b) => b.e1rm - a.e1rm).filter((x, i, arr) => arr.findIndex((y) => y.exercise === x.exercise) === i).slice(0, 3),
    improvement,
    bestWeeks,
    favoriteDay: dates.length ? WEEKDAYS[fav] : null,
  };
}

const DAY = 86400000;
/** Lunes de la semana de una fecha, en ms. */
function mondayOf(d: string) {
  const t = Date.parse(d + 'T12:00:00Z');
  return t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
}

export type Wrapped = ReturnType<typeof buildWrapped> & { name: string; percentile: number | null; weight: { from: number; to: number } | null };

/** Resumen de un usuario en un periodo, con su posición frente al resto de IronRivals. */
export async function loadWrapped(db: DB, userId: string, p: Period): Promise<Wrapped> {
  const rows = await db.select({ id: sets.id, date: workouts.date, workoutId: workouts.id, exercise: exercises.name, muscle: exercises.muscle, weight: sets.weight, reps: sets.reps })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(and(eq(workouts.userId, userId), lte(workouts.date, p.to), sql`${sets.weight} > 0`, sql`${sets.reps} > 0`));
  const trained = await db.select({ id: workouts.id, date: workouts.date }).from(workouts)
    .where(and(eq(workouts.userId, userId), gte(workouts.date, p.from), lte(workouts.date, p.to)));
  const w = buildWrapped(rows, p, trained);
  const [me] = await db.select({ name: users.name }).from(users).where(eq(users.id, userId));

  // percentil por volumen: solo entre usuarios reales que entrenaron en el periodo (y si hay suficientes)
  const vols = await db.select({ userId: workouts.userId, v: sql<number>`sum(${sets.weight} * ${sets.reps})::float` })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(users, eq(users.id, workouts.userId))
    .where(and(eq(users.isDemo, false), gte(workouts.date, p.from), lte(workouts.date, p.to)))
    .groupBy(workouts.userId);
  const others = vols.filter((v) => v.userId !== userId);
  const percentile = w.volume > 0 && others.length >= 4 ? Math.round((others.filter((v) => v.v < w.volume).length / others.length) * 100) : null;

  const bw = await db.select({ kg: bodyWeights.weightKg }).from(bodyWeights)
    .where(and(eq(bodyWeights.userId, userId), gte(bodyWeights.date, p.from), lte(bodyWeights.date, p.to))).orderBy(asc(bodyWeights.date));
  return { ...w, name: me?.name ?? '', percentile, weight: bw.length >= 2 ? { from: bw[0].kg, to: bw[bw.length - 1].kg } : null };
}
