import { and, desc, eq, inArray, lte, max, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, leagueMembers, leagueResults, leagueWeeks, sets, users, workouts } from '@/db/schema';
import { shiftDate } from './data';
import { buildWrapped, type WSet } from './wrapped';

export const DIVISIONS = [
  { name: 'Bronce', color: '#cd7f32', emoji: '🥉' },
  { name: 'Plata', color: '#c0c7d1', emoji: '🥈' },
  { name: 'Oro', color: '#ffd23f', emoji: '🥇' },
  { name: 'Platino', color: '#7fe3d4', emoji: '💠' },
  { name: 'Diamante', color: '#7aa7ff', emoji: '💎' },
] as const;
const TOP = DIVISIONS.length - 1;

/** Cómo se puntúa (también se enseña en la página). */
export const RULES = { perDay: 10, perPr: 5, maxPrs: 6, bonusDays: 3, bonus: 15 };

/** Lunes de la semana de una fecha. */
export function mondayOf(d: string) {
  const day = (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7;
  return shiftDate(d, -day);
}

/** Puntos de una semana: 10 por día entrenado, 5 por récord (máx. 6) y 15 extra si entrenas 3 días o más. */
export function weekPoints(all: WSet[], monday: string, until = shiftDate(monday, 6)) {
  const w = buildWrapped(all, { key: monday, label: '', kind: 'month', from: monday, to: until });
  const prs = Math.min(w.prs, RULES.maxPrs);
  return { points: w.days * RULES.perDay + prs * RULES.perPr + (w.days >= RULES.bonusDays ? RULES.bonus : 0), days: w.days, prs };
}

/**
 * Quién sube y quién baja en una división ya ordenada por puntos.
 * Con 6 o más: suben los 3 primeros y bajan los 3 últimos. Con menos: sube el primero.
 * Nunca sube quien hizo 0 puntos, y quien hizo 0 siempre baja.
 */
export function moves(points: number[], division: number) {
  const n = points.length, up = n >= 6 ? 3 : n >= 2 ? 1 : points[0] >= 40 ? 1 : 0;
  return points.map((p, i) => {
    if (division < TOP && i < up && p > 0) return 1;
    if (division > 0 && (p === 0 || (n >= 6 && i >= n - 3))) return -1;
    return 0;
  });
}

/** Orden de la clasificación: puntos, luego récords, días y nombre. */
export function leagueOrder<T extends { points: number; prs: number; days: number; name: string }>(rows: T[]) {
  return [...rows].sort((a, b) => b.points - a.points || b.prs - a.prs || b.days - a.days || a.name.localeCompare(b.name));
}

export async function setsUntil(db: DB, userIds: string[], until: string) {
  if (!userIds.length) return new Map<string, WSet[]>();
  const rows = await db.select({ userId: workouts.userId, id: sets.id, date: workouts.date, workoutId: workouts.id, exercise: exercises.name, muscle: exercises.muscle, weight: sets.weight, reps: sets.reps })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(and(inArray(workouts.userId, userIds), lte(workouts.date, until), sql`${sets.weight} > 0`, sql`${sets.reps} > 0`));
  const m = new Map<string, WSet[]>(userIds.map((id) => [id, []]));
  for (const { userId, ...s } of rows) m.get(userId)!.push(s);
  return m;
}

/** Cierra las semanas que hayan terminado (una sola vez cada una): guarda resultados y mueve de división. */
export async function closeWeeks(db: DB, today: string) {
  const current = mondayOf(today);
  const [{ last }] = await db.select({ last: max(leagueWeeks.week) }).from(leagueWeeks);
  let week = last ? shiftDate(last, 7) : shiftDate(current, -7);
  if (week < shiftDate(current, -7 * 8)) week = shiftDate(current, -7 * 8); // si nadie entró en mucho tiempo, no recalcular meses
  for (; week < current; week = shiftDate(week, 7)) {
    const [claimed] = await db.insert(leagueWeeks).values({ week }).onConflictDoNothing().returning();
    if (!claimed) continue; // otra petición ya la está cerrando
    const end = shiftDate(week, 6);
    const members = await db.select().from(leagueMembers).where(sql`${leagueMembers.joinedAt} <= ${end + 'T23:59:59Z'}::timestamptz`);
    const all = await setsUntil(db, members.map((m) => m.userId), end);
    for (let d = 0; d <= TOP; d++) {
      const group = members.filter((m) => m.division === d)
        .map((m) => ({ userId: m.userId, ...weekPoints(all.get(m.userId) ?? [], week) }))
        .sort((a, b) => b.points - a.points);
      if (!group.length) continue;
      const mv = moves(group.map((g) => g.points), d);
      await db.insert(leagueResults).values(group.map((g, i) => ({ week, userId: g.userId, division: d, points: g.points, place: i + 1, move: mv[i] }))).onConflictDoNothing();
      for (let i = 0; i < group.length; i++) if (mv[i]) await db.update(leagueMembers).set({ division: d + mv[i] }).where(eq(leagueMembers.userId, group[i].userId));
    }
  }
}

export async function joinLeague(db: DB, userId: string) {
  await db.insert(leagueMembers).values({ userId }).onConflictDoNothing();
}
export async function leaveLeague(db: DB, userId: string) {
  await db.delete(leagueMembers).where(eq(leagueMembers.userId, userId));
}

/** La clasificación en directo de tu división esta semana y tu resultado de la semana pasada. */
export async function leagueView(db: DB, userId: string, today: string) {
  await closeWeeks(db, today);
  const [me] = await db.select().from(leagueMembers).where(eq(leagueMembers.userId, userId));
  if (!me) return null;
  const monday = mondayOf(today);
  const group = await db.select({ userId: leagueMembers.userId, name: users.name }).from(leagueMembers).innerJoin(users, eq(users.id, leagueMembers.userId))
    .where(eq(leagueMembers.division, me.division));
  const all = await setsUntil(db, group.map((g) => g.userId), today);
  const table = leagueOrder(group.map((g) => ({ ...g, ...weekPoints(all.get(g.userId) ?? [], monday, today) })));
  const mv = moves(table.map((t) => t.points), me.division);
  const [last] = await db.select().from(leagueResults).where(eq(leagueResults.userId, userId)).orderBy(desc(leagueResults.week)).limit(1);
  return {
    division: me.division,
    daysLeft: 7 - ((new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7),
    table: table.map((t, i) => ({ ...t, place: i + 1, zone: mv[i], me: t.userId === userId })),
    last: last && last.week === shiftDate(monday, -7) ? last : null,
  };
}

export async function isLeagueMember(db: DB, userId: string) {
  const [m] = await db.select({ d: leagueMembers.division }).from(leagueMembers).where(eq(leagueMembers.userId, userId));
  return m ? m.d : null;
}
