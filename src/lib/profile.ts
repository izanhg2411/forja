import { eq, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, sets, users, workouts } from '@/db/schema';
import { ageOn, currentWeight } from './body';
import { e1rm } from './calc';
import { getWorkoutDetail, listWorkouts, shiftDate } from './data';
import { getRoutine } from './routine';
import { canView, followCounts, followState, isOnline, lastSeenText, publicProfile, trainedDays, userStreak } from './social';
import { muscleRanks, overallRank, type ExerciseBest } from './strength';

/** La mejor serie (mayor 1RM estimado; si empatan, la de más peso) de cada ejercicio del usuario. */
export async function bestPerExercise(db: DB, userId: string): Promise<ExerciseBest[]> {
  const rows = await db.select({
    exerciseId: sets.exerciseId, name: exercises.name, muscle: exercises.muscle, equipment: exercises.equipment, weight: sets.weight, reps: sets.reps, date: workouts.date,
  }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId)).innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(eq(workouts.userId, userId));
  const best = new Map<number, ExerciseBest>();
  for (const r of rows) {
    const b = best.get(r.exerciseId);
    // a igual 1RM estimado, la serie más pesada (38 × 6 dice más que 36 × 8)
    const now = e1rm(r.weight, r.reps), was = b ? e1rm(b.weight, b.reps) : -1;
    if (!b || now > was || (now === was && r.weight > b.weight)) best.set(r.exerciseId, r);
  }
  return [...best.values()];
}

/** usePicks = false en los rankings entre personas: ahí manda siempre la regla común (peso libre primero). */
export async function strengthProfile(db: DB, userId: string, gender: string | null, bodyweight: number | null, usePicks = true) {
  const bw = bodyweight ?? (gender === 'mujer' ? 62 : 75);
  const [u] = usePicks ? await db.select({ picks: users.rankPicks }).from(users).where(eq(users.id, userId)) : [];
  const ranks = muscleRanks(await bestPerExercise(db, userId), bw, gender, u?.picks ?? {});
  return { ranks, overall: overallRank(ranks), estimatedBodyweight: bodyweight == null };
}

/** Todo lo que se ve en un perfil, respetando quién puede ver qué. */
export async function loadProfile(db: DB, viewer: { id: string; isAdmin: boolean }, ownerId: string, today: string) {
  const p = await publicProfile(db, ownerId);
  if (!p || (p.isDemo && viewer.id !== ownerId && !viewer.isAdmin)) return null;
  const isMe = viewer.id === ownerId;
  const [counts, state, followsMe] = await Promise.all([
    followCounts(db, ownerId),
    isMe ? Promise.resolve('none' as const) : followState(db, viewer.id, ownerId),
    isMe ? Promise.resolve('none' as const) : followState(db, ownerId, viewer.id),
  ]);
  const visible = await canView(db, viewer, p);
  const base = { id: p.id, name: p.name, username: p.username, avatar: p.avatar, instagram: p.instagram, tiktok: p.tiktok, isMe, isPrivate: p.isPrivate, counts, state, followsMe: followsMe === 'following', visible };
  if (!visible) return { ...base, content: null };

  const weight = await currentWeight(db, ownerId);
  const showStats = isMe || p.showBodyStats || viewer.isAdmin;
  const [strength, streak, routine, recent, days] = await Promise.all([
    strengthProfile(db, ownerId, p.gender, weight?.weightKg ?? null),
    userStreak(db, ownerId, today),
    getRoutine(db, ownerId),
    listWorkouts(db, ownerId, 30),
    trainedDays(db, ownerId, shiftDate(today, -7 * 26)),
  ]);
  const details = await Promise.all(recent.slice(0, 15).map((w) => getWorkoutDetail(db, ownerId, w.id)));
  return {
    ...base,
    content: {
      online: isOnline(p.lastActiveAt), lastSeen: lastSeenText(p.lastActiveAt),
      body: { gender: p.gender, heightCm: p.heightCm, weightKg: weight?.weightKg ?? null, strength: strength.overall?.level ?? null },
      stats: showStats ? { age: ageOn(p.birthDate, today), heightCm: p.heightCm, weightKg: weight?.weightKg ?? null, gender: p.gender } : null,
      showBodyStats: p.showBodyStats,
      strength, streak, routine, days, details,
      totals: { workouts: await countWorkouts(db, ownerId) },
    },
  };
}

async function countWorkouts(db: DB, userId: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(workouts).where(eq(workouts.userId, userId));
  return Number(r.n);
}
