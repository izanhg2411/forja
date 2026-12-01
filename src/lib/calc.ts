/** Cálculos de entrenamiento. Sin dependencias, para poder probarlos aislados. */

/** Repeticiones que cuenta la fórmula: con más, la estimación deja de ser fiable y se dispara. */
export const E1RM_MAX_REPS = 12;

/**
 * 1RM estimado con la fórmula de Epley. Con 1 repetición es el propio peso.
 * Por encima de 12 repeticiones se calcula como 12 (60 kg × 24 no son 108 kg de máximo).
 */
export function e1rm(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return round1(weight * (1 + Math.min(reps, E1RM_MAX_REPS) / 30));
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export type SetLike = { id: number; weight: number; reps: number; date: string; workoutId: number };

/**
 * Marca como récord las series que superan el mejor 1RM estimado de todas las anteriores
 * del mismo ejercicio (por fecha y, dentro del mismo día, por orden de registro).
 */
export function markRecords<T extends SetLike>(setsOfOneExercise: T[]): (T & { e1rm: number; isRecord: boolean })[] {
  const ordered = [...setsOfOneExercise].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  let best = 0;
  return ordered.map((s) => {
    const v = e1rm(s.weight, s.reps);
    const isRecord = v > best;
    if (isRecord) best = v;
    return { ...s, e1rm: v, isRecord };
  });
}

export type ProgressPoint = { date: string; bestE1rm: number; topWeight: number; volume: number };

/** Agrupa las series por día: mejor 1RM estimado, peso más alto y volumen (peso × reps). */
export function progressByDay(setsOfOneExercise: SetLike[]): ProgressPoint[] {
  const byDay = new Map<string, ProgressPoint>();
  for (const s of setsOfOneExercise) {
    const p = byDay.get(s.date) ?? { date: s.date, bestE1rm: 0, topWeight: 0, volume: 0 };
    p.bestE1rm = Math.max(p.bestE1rm, e1rm(s.weight, s.reps));
    p.topWeight = Math.max(p.topWeight, s.weight);
    p.volume = round1(p.volume + s.weight * s.reps);
    byDay.set(s.date, p);
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Días seguidos (semanas) entrenando: cuenta semanas consecutivas con al menos un entrenamiento. */
export function weekStreak(dates: string[], today: string): number {
  const weeks = new Set(dates.map(isoWeekKey));
  let streak = 0;
  let cursor = new Date(today + 'T12:00:00Z');
  // si esta semana aún no ha entrenado, la racha cuenta desde la semana pasada
  if (!weeks.has(isoWeekKey(today))) cursor = addDays(cursor, -7);
  while (weeks.has(isoWeekKey(cursor.toISOString().slice(0, 10)))) {
    streak++;
    cursor = addDays(cursor, -7);
  }
  return streak;
}

function addDays(d: Date, n: number) { const c = new Date(d); c.setUTCDate(c.getUTCDate() + n); return c; }

export function isoWeekKey(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  const day = (d.getUTCDay() + 6) % 7; // lunes = 0
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function formatKg(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n) + ' kg';
}
