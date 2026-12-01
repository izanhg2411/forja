import { and, desc, eq, inArray, lte, ne } from 'drizzle-orm';
import type { DB } from '@/db';
import { sets, workouts } from '@/db/schema';
import { e1rm } from './calc';

/** «8-12» → {low: 8, high: 12}; «5» → {5, 5}; «45 s» u otros textos → null (no son repeticiones). */
export function parseReps(reps: string): { low: number; high: number } | null {
  const t = reps.trim().toLowerCase();
  if (/s|seg|min/.test(t)) return null;
  const m = t.match(/^(\d+)\s*(?:[-–a]\s*(\d+))?$/);
  if (!m) return null;
  const low = Number(m[1]), high = Number(m[2] ?? m[1]);
  return low > 0 && high >= low ? { low, high } : null;
}

/** Cuánto subir de peso según el material. */
export function increment(equipment: string, weight: number) {
  switch (equipment) {
    case 'Mancuernas': return 2;
    case 'Kettlebell': return 4;
    case 'Peso corporal': return 0;
    case 'Máquina': return weight >= 100 ? 5 : 2.5;
    default: return 2.5;
  }
}

export type LastSession = { date: string; sets: [number, number][] };
export type Suggestion = { weight: number; reps: number; reason: 'subir' | 'repetir' | 'primera'; last: { weight: number; reps: number; date: string } | null };

/**
 * Doble progresión: si en la última sesión hiciste el tope del rango con el peso más alto, sube peso
 * (y vuelve al mínimo de repeticiones); si no, mismo peso y una repetición más.
 */
export function suggest(last: LastSession | null, target: { low: number; high: number } | null, equipment: string): Suggestion | null {
  if (!last || !last.sets.length) return target ? { weight: 0, reps: target.low, reason: 'primera', last: null } : null;
  const top = Math.max(...last.sets.map(([w]) => w));
  const repsAtTop = Math.max(...last.sets.filter(([w]) => w === top).map(([, r]) => r));
  const lastTop = { weight: top, reps: repsAtTop, date: last.date };
  if (!target) return { weight: top, reps: repsAtTop, reason: 'repetir', last: lastTop };
  const inc = increment(equipment, top);
  if (repsAtTop >= target.high && inc > 0) return { weight: top + inc, reps: target.low, reason: 'subir', last: lastTop };
  return { weight: top, reps: Math.min(target.high, Math.max(target.low, repsAtTop + 1)), reason: 'repetir', last: lastTop };
}

/** Última sesión anterior de cada ejercicio (sin contar el entrenamiento indicado). */
export async function lastSessions(db: DB, userId: string, exerciseIds: number[], upToDate: string, excludeWorkoutId?: number) {
  const out = new Map<number, LastSession>();
  if (!exerciseIds.length) return out;
  const rows = await db.select({ exerciseId: sets.exerciseId, workoutId: sets.workoutId, date: workouts.date, weight: sets.weight, reps: sets.reps })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(workouts.userId, userId), inArray(sets.exerciseId, exerciseIds), lte(workouts.date, upToDate),
      excludeWorkoutId ? ne(workouts.id, excludeWorkoutId) : undefined))
    .orderBy(desc(workouts.date), desc(workouts.id), sets.id);
  const chosen = new Map<number, number>(); // ejercicio → entrenamiento elegido (el más reciente)
  for (const r of rows) {
    if (!chosen.has(r.exerciseId)) chosen.set(r.exerciseId, r.workoutId);
    if (chosen.get(r.exerciseId) !== r.workoutId) continue;
    const s = out.get(r.exerciseId) ?? { date: r.date, sets: [] };
    s.sets.push([r.weight, r.reps]);
    out.set(r.exerciseId, s);
  }
  return out;
}

export type Goal = {
  exerciseId: number; name: string; equipment: string; muscle?: string; sets: number; reps: string;
  range: { low: number; high: number } | null; suggestion: Suggestion | null; lastBestE1rm: number | null;
};

export type GoalItem = { exerciseId: number; name: string; equipment: string; muscle?: string; sets: number; reps: string };

/** Objetivos de cada ejercicio del día: series × reps de la rutina y peso sugerido. */
export async function goalsFor(db: DB, userId: string, items: GoalItem[], date: string, excludeWorkoutId?: number): Promise<Goal[]> {
  const last = await lastSessions(db, userId, items.map((i) => i.exerciseId), date, excludeWorkoutId);
  return items.map((i) => {
    const range = parseReps(i.reps);
    const l = last.get(i.exerciseId) ?? null;
    return {
      ...i, range, suggestion: suggest(l, range, i.equipment),
      lastBestE1rm: l ? Math.max(...l.sets.map(([w, r]) => e1rm(w, r))) : null,
    };
  });
}

const fmt = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n);

/** Texto corto del objetivo: «80 kg × 8 · última vez 77,5 × 12, toca subir». */
export function goalText(g: Goal) {
  const s = g.suggestion;
  if (!s) return `${g.sets} × ${g.reps}`;
  if (s.reason === 'primera') return `${g.sets} × ${g.reps} · primera vez: busca un peso con el que llegues justo`;
  const target = s.weight > 0 ? `${fmt(s.weight)} kg × ${s.reps}` : `${s.reps} repeticiones`;
  const last = s.last ? `${s.last.weight > 0 ? fmt(s.last.weight) + ' × ' : ''}${s.last.reps}` : '';
  return `${target}${last ? ` · la última vez ${last}${s.reason === 'subir' ? ', toca subir' : ''}` : ''}`;
}
