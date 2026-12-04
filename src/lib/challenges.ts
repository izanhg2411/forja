import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { DB } from '@/db';
import { challenges, exercises, sets, users, workouts } from '@/db/schema';
import { e1rm, round1 } from './calc';
import { HttpError, shiftDate } from './data';
import { canView } from './social';

export const CHALLENGE_WEEKS = [2, 4, 6, 8] as const;

type S = { date: string; weight: number; reps: number };

/**
 * Lo que ha mejorado uno en el reto, en %: su mejor 1RM estimado durante el reto frente a su PR al empezar.
 * Si no tenía PR de ese ejercicio, cuenta desde su primera sesión del reto. Se valora el avance, no los kilos.
 */
export function challengeScore(during: S[], base: number | null) {
  if (!during.length) return { pct: null, best: null, base };
  const ordered = [...during].sort((a, b) => a.date.localeCompare(b.date));
  const first = ordered[0].date;
  const from = base ?? Math.max(...ordered.filter((s) => s.date === first).map((s) => e1rm(s.weight, s.reps)));
  let best = ordered[0];
  for (const s of ordered) if (e1rm(s.weight, s.reps) > e1rm(best.weight, best.reps)) best = s;
  const top = e1rm(best.weight, best.reps);
  return { pct: from > 0 ? round1(Math.max(0, ((top - from) / from) * 100)) : 0, best: { weight: best.weight, reps: best.reps, e1rm: top }, base: from };
}

export async function setsOf(db: DB, userId: string, exerciseId: number, from: string | null, to: string) {
  return db.select({ date: workouts.date, weight: sets.weight, reps: sets.reps }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(workouts.userId, userId), eq(sets.exerciseId, exerciseId), from ? gte(workouts.date, from) : undefined, lte(workouts.date, to)));
}

/** PR (mejor 1RM estimado) antes de una fecha; null si nunca lo ha hecho. */
async function prBefore(db: DB, userId: string, exerciseId: number, date: string) {
  const rows = await db.select({ weight: sets.weight, reps: sets.reps }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(and(eq(workouts.userId, userId), eq(sets.exerciseId, exerciseId), lt(workouts.date, date)));
  const best = Math.max(0, ...rows.map((r) => e1rm(r.weight, r.reps)));
  return best > 0 ? best : null;
}

export async function createChallenge(db: DB, me: { id: string; isAdmin: boolean }, input: { opponentId: string; exerciseId: number; weeks: number }) {
  if (input.opponentId === me.id) throw new HttpError(400, 'No puedes retarte a ti');
  if (!(CHALLENGE_WEEKS as readonly number[]).includes(input.weeks)) throw new HttpError(400, 'Elige 2, 4, 6 u 8 semanas');
  const [other] = await db.select({ id: users.id, isPrivate: users.isPrivate, isDemo: users.isDemo }).from(users).where(eq(users.id, input.opponentId));
  if (!other || other.isDemo) throw new HttpError(404, 'Ese usuario no existe');
  if (!(await canView(db, me, other))) throw new HttpError(403, 'Para retarle tienes que seguirle');
  const [ex] = await db.select({ id: exercises.id }).from(exercises).where(and(eq(exercises.id, input.exerciseId), isNull(exercises.userId)));
  if (!ex) throw new HttpError(400, 'Elige un ejercicio de la lista');
  const pair = or(and(eq(challenges.creatorId, me.id), eq(challenges.opponentId, other.id)), and(eq(challenges.creatorId, other.id), eq(challenges.opponentId, me.id)));
  const open = await db.select({ id: challenges.id, status: challenges.status, endDate: challenges.endDate }).from(challenges)
    .where(and(pair, eq(challenges.exerciseId, ex.id), inArray(challenges.status, ['pending', 'active'])));
  if (open.length) throw new HttpError(409, 'Ya tenéis un reto abierto con ese ejercicio');
  const [c] = await db.insert(challenges).values({ creatorId: me.id, opponentId: other.id, exerciseId: ex.id, weeks: input.weeks }).returning({ id: challenges.id });
  return c;
}

/** Aceptar o rechazar (solo el retado). Al aceptar empieza hoy y se guarda el PR de cada uno. */
export async function respondChallenge(db: DB, userId: string, id: number, accept: boolean, today: string) {
  const [c] = await db.select().from(challenges).where(eq(challenges.id, id));
  if (!c || c.opponentId !== userId) throw new HttpError(404, 'Ese reto no existe');
  if (c.status !== 'pending') throw new HttpError(409, 'Ese reto ya no está pendiente');
  if (!accept) { await db.update(challenges).set({ status: 'declined' }).where(eq(challenges.id, id)); return { status: 'declined' }; }
  const [creatorBase, opponentBase] = await Promise.all([prBefore(db, c.creatorId, c.exerciseId, today), prBefore(db, c.opponentId, c.exerciseId, today)]);
  await db.update(challenges).set({ status: 'active', startDate: today, endDate: shiftDate(today, c.weeks * 7 - 1), creatorBase, opponentBase }).where(eq(challenges.id, id));
  return { status: 'active' };
}

/** El que retó puede cancelarlo mientras no lo hayan aceptado. */
export async function cancelChallenge(db: DB, userId: string, id: number) {
  const [c] = await db.select().from(challenges).where(eq(challenges.id, id));
  if (!c || c.creatorId !== userId) throw new HttpError(404, 'Ese reto no existe');
  if (c.status !== 'pending') throw new HttpError(409, 'Ya no se puede cancelar');
  await db.update(challenges).set({ status: 'cancelled' }).where(eq(challenges.id, id));
}

export type ChallengeSide = { id: string; name: string; pct: number | null; best: { weight: number; reps: number; e1rm: number } | null; base: number | null };
export type ChallengeView = {
  id: number; exercise: string; weeks: number; status: 'pending' | 'active' | 'finished'; mine: boolean; startDate: string | null; endDate: string | null;
  daysLeft: number | null; me: ChallengeSide; other: ChallengeSide; leader: 'me' | 'other' | null;
};

/** Mis retos (pendientes, en curso y terminados), con el marcador en directo. */
export async function listChallenges(db: DB, userId: string, today: string): Promise<ChallengeView[]> {
  const cr = alias(users, 'cr'), op = alias(users, 'op');
  const rows = await db.select({ c: challenges, exercise: exercises.name, crName: cr.name, opName: op.name }).from(challenges)
    .innerJoin(exercises, eq(exercises.id, challenges.exerciseId)).innerJoin(cr, eq(cr.id, challenges.creatorId)).innerJoin(op, eq(op.id, challenges.opponentId))
    .where(and(or(eq(challenges.creatorId, userId), eq(challenges.opponentId, userId)), inArray(challenges.status, ['pending', 'active'])))
    .orderBy(desc(challenges.createdAt), asc(challenges.id));
  const out: ChallengeView[] = [];
  for (const { c, exercise, crName, opName } of rows) {
    const mine = c.creatorId === userId;
    const sides = [{ id: c.creatorId, name: crName, base: c.creatorBase }, { id: c.opponentId, name: opName, base: c.opponentBase }];
    const [meS, otherS] = mine ? sides : [sides[1], sides[0]];
    const finished = c.status === 'active' && c.endDate! < today;
    if (finished && c.endDate! < shiftDate(today, -30)) continue; // los terminados se enseñan un mes
    const side = async (s: (typeof sides)[number]): Promise<ChallengeSide> => {
      if (c.status !== 'active') return { id: s.id, name: s.name, pct: null, best: null, base: null };
      const r = challengeScore(await setsOf(db, s.id, c.exerciseId, c.startDate, c.endDate! < today ? c.endDate! : today), s.base);
      return { id: s.id, name: s.name, ...r };
    };
    const [a, b] = await Promise.all([side(meS), side(otherS)]);
    const pa = a.pct ?? -1, pb = b.pct ?? -1;
    out.push({
      id: c.id, exercise, weeks: c.weeks, status: c.status === 'pending' ? 'pending' : finished ? 'finished' : 'active', mine,
      startDate: c.startDate, endDate: c.endDate,
      daysLeft: c.endDate && !finished ? Math.round((Date.parse(c.endDate) - Date.parse(today)) / 86400000) + 1 : null,
      me: a, other: b, leader: pa === pb ? null : pa > pb ? 'me' : 'other',
    });
  }
  // primero lo que te pide respuesta, luego en curso, luego terminados
  const order = (v: ChallengeView) => (v.status === 'pending' && !v.mine ? 0 : v.status === 'active' ? 1 : v.status === 'pending' ? 2 : 3);
  return out.sort((x, y) => order(x) - order(y));
}

/** Retos que esperan tu respuesta (para el aviso). */
export async function pendingChallenges(db: DB, userId: string) {
  const rows = await db.select({ id: challenges.id }).from(challenges).where(and(eq(challenges.opponentId, userId), eq(challenges.status, 'pending')));
  return rows.length;
}
