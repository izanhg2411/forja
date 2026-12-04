/**
 * «Tu coach»: lee todo el historial y saca conclusiones que no se ven a simple vista.
 *
 * - Próxima subida de rango por músculo: qué serie exacta te hace falta y, con tu ritmo de
 *   progreso (regresión lineal del 1RM estimado), en qué fecha llegarás si sigues así.
 * - Series por músculo a la semana (media de 4 semanas) comparadas con un rango orientativo.
 * - Estancamientos: ejercicios con varias sesiones seguidas sin mejorar, con una propuesta concreta.
 * - Desequilibrios: empuje/tirón, cuádriceps/femoral y músculos que se quedan atrás en rango.
 * - Músculos olvidados: los que entrenabas y llevas tiempo sin tocar.
 *
 * Son funciones puras sobre las sesiones para poder probarlas sin base de datos.
 */
import { and, eq, gt } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, sets, users, workouts } from '@/db/schema';
import { currentWeight } from './body';
import { e1rm, E1RM_MAX_REPS, round1 } from './calc';
import { increment } from './goals';
import { BODY_MUSCLES, FREE_WEIGHT, levelFor, RANKS, rankFor, SKIP, type BodyMuscle, type ExerciseBest, type Rank } from './strength';

export type CoachSet = { weight: number; reps: number };
export type CoachSession = { date: string; exerciseId: number; name: string; muscle: string; equipment: string; sets: CoachSet[] };

const DAY = 86400000;
/** Número a la española: 0,5 · 87,5 */
export const n = (x: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(x);
const toDay = (iso: string) => Math.round(Date.parse(iso + 'T12:00:00Z') / DAY);
const fromDay = (d: number) => new Date(d * DAY).toISOString().slice(0, 10);

/** Carga real de la serie (en peso corporal se suma el propio peso). */
const loadOf = (equipment: string, weight: number, bw: number) => (equipment === 'Peso corporal' ? bw + weight : weight);

function bestE1rm(s: CoachSession, bw: number) {
  let m = 0;
  for (const x of s.sets) m = Math.max(m, e1rm(loadOf(s.equipment, x.weight, bw), x.reps));
  return m;
}

/** Repeticiones con las que sueles trabajar ese ejercicio (mediana de las últimas sesiones). */
function usualReps(list: CoachSession[]) {
  const reps = list.slice(-4).flatMap((s) => s.sets.map((x) => x.reps)).filter((r) => r > 0).sort((a, b) => a - b);
  if (!reps.length) return 8;
  return Math.max(1, Math.min(E1RM_MAX_REPS, reps[Math.floor(reps.length / 2)]));
}

/** Peso que da un 1RM estimado con esas repeticiones (la fórmula de Epley al revés). */
export function weightForE1rm(target: number, reps: number) {
  return reps <= 1 ? target : target / (1 + Math.min(reps, E1RM_MAX_REPS) / 30);
}

/** Pendiente (kg de 1RM estimado por semana) por mínimos cuadrados. null si no hay datos suficientes. */
export function trendPerWeek(points: { day: number; value: number }[]) {
  if (points.length < 3) return null;
  const span = points.at(-1)!.day - points[0].day;
  if (span < 14) return null;
  const n = points.length;
  const mx = points.reduce((a, p) => a + p.day, 0) / n;
  const my = points.reduce((a, p) => a + p.value, 0) / n;
  let num = 0, den = 0;
  for (const p of points) { num += (p.day - mx) * (p.value - my); den += (p.day - mx) ** 2; }
  return den ? (num / den) * 7 : null;
}

function byExercise(sessions: CoachSession[]) {
  const m = new Map<number, CoachSession[]>();
  for (const s of [...sessions].sort((a, b) => a.date.localeCompare(b.date))) {
    if (!s.sets.length) continue;
    const l = m.get(s.exerciseId) ?? [];
    l.push(s);
    m.set(s.exerciseId, l);
  }
  return m;
}

// ---------- 1. Próxima subida de rango ----------

export type RankUp = {
  muscle: BodyMuscle;
  exerciseId: number;
  exercise: string;
  from: Rank;
  to: Rank;
  /** serie que te sube de rango con tus repeticiones de siempre */
  target: { weight: number; reps: number };
  /** kg que faltan sobre tu mejor marca en esa misma serie */
  missingKg: number;
  /** % de 1RM estimado que falta */
  gapPct: number;
  /** progreso actual en kg de 1RM estimado por semana (null: pocos datos) */
  perWeek: number | null;
  /** fecha estimada si sigues a este ritmo (null: no se puede estimar o está muy lejos) */
  eta: string | null;
  /** ejercicio de peso corporal: el peso es lastre */
  bodyweight: boolean;
};

export function rankUps(sessions: CoachSession[], bw: number, gender: string | null | undefined, today: string, picks: Record<string, number> = {}): RankUp[] {
  const groups = byExercise(sessions);
  const t = toDay(today);
  const out: RankUp[] = [];
  for (const muscle of BODY_MUSCLES) {
    // el ejercicio que marca el rango de ese músculo: el que elijas tú o, si no, el mejor de peso libre (igual que en «Cuerpo y rangos»)
    type Cand = { level: number; list: CoachSession[]; best: ExerciseBest; e1: number };
    const cands: Cand[] = [];
    for (const list of groups.values()) {
      if (list[0].muscle !== muscle) continue;
      let best: ExerciseBest | null = null, bestE = 0;
      for (const s of list) for (const x of s.sets) {
        const v = e1rm(loadOf(s.equipment, x.weight, bw), x.reps);
        if (v > bestE) { bestE = v; best = { exerciseId: s.exerciseId, name: s.name, muscle: s.muscle, equipment: s.equipment, weight: x.weight, reps: x.reps }; }
      }
      if (!best) continue;
      const level = levelFor(best, bw, gender);
      if (level != null && level > 0) cands.push({ level, list, best, e1: bestE });
    }
    cands.sort((a, b) => b.level - a.level);
    const top = cands.find((c) => c.best.exerciseId === picks[muscle]) ?? cands.find((c) => FREE_WEIGHT.has(c.best.equipment)) ?? cands[0];
    if (!top) continue;
    const from = rankFor(top.level);
    const idx = RANKS.findIndex((r) => r.key === from.key);
    const to = RANKS[idx + 1];
    if (!to) continue; // ya es élite
    // la referencia es lineal: el 1RM necesario es proporcional al nivel
    const neededE1 = top.e1 * (to.min / top.level);
    const reps = usualReps(top.list);
    const step = increment(top.best.equipment, top.best.weight) || 1;
    const bwExtra = top.best.equipment === 'Peso corporal' ? bw : 0;
    let weight = Math.ceil((weightForE1rm(neededE1, reps) - bwExtra) / step - 1e-9) * step;
    // por redondeos, asegúrate de que de verdad llega
    while (e1rm(weight + bwExtra, reps) < neededE1 - 0.05) weight += step;
    const currentAtReps = Math.max(...top.list.flatMap((s) => s.sets.filter((x) => x.reps >= reps).map((x) => x.weight)), 0);
    const recent = top.list.filter((s) => toDay(s.date) >= t - 84).map((s) => ({ day: toDay(s.date), value: bestE1rm(s, bw) }));
    // para no ser optimista: como mucho un 2 % de tu 1RM por semana (los saltos por cambiar de máquina engañan)
    const rawTrend = trendPerWeek(recent);
    const perWeek = rawTrend == null ? null : Math.min(rawTrend, top.e1 * 0.02);
    let eta: string | null = null;
    if (perWeek != null && perWeek > 0.1) {
      const weeks = (neededE1 - top.e1) / perWeek;
      if (weeks <= 52) eta = fromDay(t + Math.max(7, Math.round(weeks * 7)));
    }
    out.push({
      muscle, exerciseId: top.best.exerciseId, exercise: top.best.name, from, to, target: { weight: round1(weight), reps },
      missingKg: round1(Math.max(0, weight - currentAtReps)), gapPct: neededE1 / top.e1 - 1,
      perWeek: perWeek == null ? null : round1(perWeek), eta, bodyweight: top.best.equipment === 'Peso corporal',
    });
  }
  return out.sort((a, b) => a.gapPct - b.gapPct);
}

// ---------- 2. Volumen semanal por músculo ----------

export type VolumeStatus = 'nada' | 'poco' | 'mejorable' | 'bien' | 'mucho';
export type MuscleVolume = { muscle: BodyMuscle; perWeek: number; status: VolumeStatus; minor: boolean };

/** Músculos pequeños o que ya trabajan mucho de forma indirecta: no se avisa si tienen poco. */
const MINOR = new Set<string>(['Antebrazo', 'Aductores', 'Core', 'Gemelo']);

export function weeklyVolume(sessions: CoachSession[], today: string, weeks = 4): MuscleVolume[] {
  const from = toDay(today) - weeks * 7;
  const count = new Map<string, number>();
  for (const s of sessions) {
    if (toDay(s.date) <= from || toDay(s.date) > toDay(today)) continue;
    count.set(s.muscle, (count.get(s.muscle) ?? 0) + s.sets.filter((x) => x.reps > 0).length);
  }
  return BODY_MUSCLES.map((muscle) => {
    const perWeek = round1((count.get(muscle) ?? 0) / weeks);
    const status: VolumeStatus = perWeek === 0 ? 'nada' : perWeek < 5 ? 'poco' : perWeek < 10 ? 'mejorable' : perWeek <= 22 ? 'bien' : 'mucho';
    return { muscle, perWeek, status, minor: MINOR.has(muscle) };
  });
}

// ---------- 3. Estancamientos ----------

export type Plateau = {
  exercise: string;
  muscle: string;
  /** sesiones seguidas sin superar la mejor marca */
  sessions: number;
  since: string;
  best: { weight: number; reps: number };
  advice: string;
};

export function plateaus(sessions: CoachSession[], bw: number, today: string): Plateau[] {
  const t = toDay(today);
  const out: Plateau[] = [];
  for (const all of byExercise(sessions).values()) {
    // solo las últimas 10 semanas: una marca rara de hace meses (otra máquina, un error al apuntar) no cuenta
    const list = all.filter((s) => toDay(s.date) > t - 70);
    if (list.length < 5) continue;
    const last = list.at(-1)!;
    if (toDay(last.date) < t - 21) continue; // ya no lo haces
    if (SKIP.has(last.name) || /segundos/i.test(last.name)) continue; // ejercicios de tiempo
    let best = 0, bestIdx = -1, bestSet = { weight: 0, reps: 0 };
    list.forEach((s, i) => {
      for (const x of s.sets) {
        const v = e1rm(loadOf(s.equipment, x.weight, bw), x.reps);
        if (v > best + 0.05) { best = v; bestIdx = i; bestSet = x; }
      }
    });
    const without = list.length - 1 - bestIdx;
    if (best <= 0 || without < 4) continue;
    const reps = usualReps(list);
    const step = increment(last.equipment, bestSet.weight) || 1;
    const lighter = Math.max(step, Math.floor((bestSet.weight * 0.9) / step) * step);
    const advice = last.equipment === 'Peso corporal'
      ? 'Cambia el estímulo 3–4 semanas: añade lastre ligero con menos repeticiones, o haz series más lentas en la bajada.'
      : reps <= 6
        ? `Pasa 3 semanas a 8–10 repeticiones con unos ${n(lighter)} kg y luego vuelve a tu rango: suele desbloquearlo.`
        : `Baja a ${n(lighter)} kg y vuelve a subir de ${n(step)} en ${n(step)} kg cuando completes las repeticiones, o cámbialo 4 semanas por otra variante de ${last.muscle.toLowerCase()}.`;
    out.push({ exercise: last.name, muscle: last.muscle, sessions: without, since: list[bestIdx].date, best: { weight: bestSet.weight, reps: bestSet.reps }, advice });
  }
  return out.sort((a, b) => b.sessions - a.sessions);
}

// ---------- 4. Desequilibrios y músculos olvidados ----------

export type Insight = { kind: 'balance' | 'olvidado' | 'rango'; text: string };

export function imbalances(volume: MuscleVolume[], ups: RankUp[]): Insight[] {
  const v = (m: string) => volume.find((x) => x.muscle === m)?.perWeek ?? 0;
  const out: Insight[] = [];
  const pairs: [string, string, number, string][] = [
    ['Pecho', 'Espalda', 1.4, 'Más series de espalda (remos, jalones) protegen los hombros y mejoran la postura.'],
    ['Cuádriceps', 'Femoral', 2, 'Un femoral fuerte respecto al cuádriceps protege la rodilla: añade curl femoral o peso muerto rumano.'],
    ['Hombro', 'Espalda', 1.5, 'Compensa con remo o face pull para que el hombro no vaya siempre hacia delante.'],
  ];
  for (const [a, b, ratio, tip] of pairs) {
    if (v(a) >= 4 && v(a) > v(b) * ratio) out.push({ kind: 'balance', text: `Haces ${n(v(a))} series de ${a.toLowerCase()} a la semana y solo ${n(v(b))} de ${b.toLowerCase()}. ${tip}` });
  }
  // músculos que se quedan atrás de rango
  const idx = (r: Rank) => RANKS.findIndex((x) => x.key === r.key);
  const main = ups.filter((u) => !MINOR.has(u.muscle));
  if (main.length >= 3) {
    const top = main.reduce((a, b) => (idx(b.from) > idx(a.from) ? b : a));
    for (const u of main) {
      const gap = idx(top.from) - idx(u.from);
      if (gap >= 2) out.push({ kind: 'rango', text: `${u.muscle} va ${gap} rangos por detrás de ${top.muscle.toLowerCase()} (${u.from.label} frente a ${top.from.label}). Es lo que más subiría tu rango global.` });
    }
  }
  return out;
}

export function forgotten(sessions: CoachSession[], today: string, days = 12): Insight[] {
  const t = toDay(today);
  const last = new Map<string, number>();
  for (const s of sessions) last.set(s.muscle, Math.max(last.get(s.muscle) ?? 0, toDay(s.date)));
  const out: Insight[] = [];
  for (const m of BODY_MUSCLES) {
    const d = last.get(m);
    if (d == null || MINOR.has(m)) continue;
    const ago = t - d;
    if (ago >= days && ago <= 120) out.push({ kind: 'olvidado', text: `Llevas ${ago} días sin entrenar ${m.toLowerCase()}. A partir de unas 2 semanas se empieza a perder parte de lo ganado.` });
  }
  return out;
}

// ---------- Todo junto ----------

export type CoachReport = {
  ups: RankUp[];
  volume: MuscleVolume[];
  plateaus: Plateau[];
  insights: Insight[];
  /** lo más importante, para la portada */
  headline: { text: string; tone: 'good' | 'warn' } | null;
  sessionsAnalyzed: number;
};

export function coachReport(sessions: CoachSession[], bw: number, gender: string | null | undefined, today: string, picks: Record<string, number> = {}): CoachReport {
  const ups = rankUps(sessions, bw, gender, today, picks);
  const volume = weeklyVolume(sessions, today);
  const pl = plateaus(sessions, bw, today);
  const insights = [...imbalances(volume, ups), ...forgotten(sessions, today)];
  const soon = [...ups].filter((u) => u.eta).sort((a, b) => a.eta!.localeCompare(b.eta!))[0] ?? ups[0];
  const set = (u: RankUp) => `${u.exercise.toLowerCase()} ${u.bodyweight ? 'con ' : ''}${n(u.target.weight)} kg${u.bodyweight ? ' de lastre' : ''} × ${u.target.reps}`;
  let headline: CoachReport['headline'] = null;
  if (soon && soon.gapPct <= 0.06) headline = { tone: 'good', text: `Estás a ${soon.missingKg > 0 ? `${n(soon.missingKg)} kg` : 'nada'} de subir a ${soon.to.label} en ${soon.muscle.toLowerCase()}: ${set(soon)}.` };
  else if (pl[0]) headline = { tone: 'warn', text: `${pl[0].exercise}: ${pl[0].sessions} sesiones sin mejorar. Tu coach tiene una propuesta.` };
  else if (soon) headline = { tone: 'good', text: `Próximo rango: ${soon.to.label} en ${soon.muscle.toLowerCase()} con ${set(soon)}.` };
  const days = new Set(sessions.map((s) => s.date)).size;
  return { ups, volume, plateaus: pl, insights, headline, sessionsAnalyzed: days };
}

// ---------- Carga desde la base de datos ----------

export async function loadCoach(db: DB, userId: string, today: string) {
  const [u] = await db.select({ gender: users.gender, picks: users.rankPicks }).from(users).where(eq(users.id, userId)).limit(1);
  const w = await currentWeight(db, userId);
  const bw = w?.weightKg ?? (u?.gender === 'mujer' ? 62 : 75);
  const rows = await db.select({
    workoutId: workouts.id, date: workouts.date, exerciseId: sets.exerciseId, name: exercises.name, muscle: exercises.muscle,
    equipment: exercises.equipment, weight: sets.weight, reps: sets.reps,
  }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(and(eq(workouts.userId, userId), gt(sets.reps, 0)));
  const map = new Map<string, CoachSession>();
  for (const r of rows) {
    const k = `${r.workoutId}:${r.exerciseId}`;
    const s = map.get(k) ?? { date: r.date, exerciseId: r.exerciseId, name: r.name, muscle: r.muscle, equipment: r.equipment, sets: [] };
    s.sets.push({ weight: r.weight, reps: r.reps });
    map.set(k, s);
  }
  return { report: coachReport([...map.values()], bw, u?.gender, today, u?.picks ?? {}), bodyweightKnown: Boolean(w) };
}
