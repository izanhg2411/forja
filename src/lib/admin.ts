import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, routineItems, routineDays, routines, sets, users, workouts } from '@/db/schema';
import { round1 } from './calc';
import { shiftDate } from './data';

/** Métricas generales. Por defecto no cuenta las cuentas de demostración. */
export async function adminOverview(db: DB, today: string, includeDemo: boolean) {
  const demoFilter = includeDemo ? sql`true` : sql`${users.isDemo} = false`;
  const [u] = await db.select({
    total: sql<number>`count(*)::int`,
    demo: sql<number>`count(*) filter (where ${users.isDemo})::int`,
  }).from(users);
  const [w] = await db.select({ n: sql<number>`count(*)::int` }).from(workouts).innerJoin(users, eq(users.id, workouts.userId)).where(demoFilter);
  const [s] = await db.select({ n: sql<number>`count(*)::int`, vol: sql<number>`coalesce(sum(${sets.weight} * ${sets.reps}), 0)` })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(users, eq(users.id, workouts.userId)).where(demoFilter);
  const since7 = shiftDate(today, -6);
  const [active] = await db.select({ n: sql<number>`count(distinct ${workouts.userId})::int` }).from(workouts)
    .innerJoin(users, eq(users.id, workouts.userId)).where(and(demoFilter, gte(workouts.date, since7)));

  // registros por día, últimos 30 días (hora de España)
  const since30 = shiftDate(today, -29);
  const day = sql<string>`to_char(${users.createdAt} at time zone 'Europe/Madrid', 'YYYY-MM-DD')`;
  const signups = await db.select({ day, n: sql<number>`count(*)::int` }).from(users)
    .where(and(demoFilter, sql`${day} >= ${since30}`)).groupBy(day);
  const byDay = new Map(signups.map((r) => [r.day, Number(r.n)]));
  const days = Array.from({ length: 30 }, (_, i) => { const d = shiftDate(since30, i); return { date: d, count: byDay.get(d) ?? 0 }; });

  return {
    users: Number(u.total) - (includeDemo ? 0 : Number(u.demo)),
    demoUsers: Number(u.demo),
    workouts: Number(w.n),
    sets: Number(s.n),
    volume: round1(Number(s.vol)),
    activeLast7: Number(active.n),
    signups: days,
  };
}

/** Lista de usuarios con su actividad. */
export async function adminUsers(db: DB, includeDemo: boolean) {
  const rows = await db.select({
    id: users.id, name: users.name, email: users.email, createdAt: users.createdAt, isDemo: users.isDemo, isAdmin: users.isAdmin,
  }).from(users).where(includeDemo ? sql`true` : eq(users.isDemo, false)).orderBy(desc(users.createdAt));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const wk = await db.select({
    userId: workouts.userId, n: sql<number>`count(distinct ${workouts.id})::int`, last: sql<string | null>`max(${workouts.date})`,
    sets: sql<number>`count(${sets.id})::int`, vol: sql<number>`coalesce(sum(${sets.weight} * ${sets.reps}), 0)`,
  }).from(workouts).leftJoin(sets, eq(sets.workoutId, workouts.id)).where(inArray(workouts.userId, ids)).groupBy(workouts.userId);
  const rt = await db.select({ userId: routines.userId, n: sql<number>`count(${routineItems.id})::int` }).from(routines)
    .leftJoin(routineDays, eq(routineDays.routineId, routines.id)).leftJoin(routineItems, eq(routineItems.dayId, routineDays.id))
    .where(inArray(routines.userId, ids)).groupBy(routines.userId);
  const wkMap = new Map(wk.map((x) => [x.userId, x]));
  const rtMap = new Map(rt.map((x) => [x.userId, Number(x.n)]));
  return rows.map((r) => {
    const a = wkMap.get(r.id);
    return {
      ...r,
      workouts: Number(a?.n ?? 0), sets: Number(a?.sets ?? 0), volume: round1(Number(a?.vol ?? 0)),
      lastWorkout: a?.last ?? null, routineExercises: rtMap.get(r.id) ?? 0,
    };
  });
}

export async function adminUser(db: DB, id: string) {
  const [u] = await db.select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt, isDemo: users.isDemo, isAdmin: users.isAdmin })
    .from(users).where(eq(users.id, id)).limit(1);
  if (!u) return null;
  // ejercicios que más hace
  const top = await db.select({ name: exercises.name, n: sql<number>`count(*)::int`, best: sql<number>`max(${sets.weight})` })
    .from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(eq(workouts.userId, id)).groupBy(exercises.name).orderBy(desc(sql`count(*)`)).limit(8);
  return { user: u, top: top.map((t) => ({ name: t.name, sets: Number(t.n), best: Number(t.best) })) };
}
