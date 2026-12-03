import { eq, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { users, workouts } from '@/db/schema';
import { currentWeight } from './body';
import { strengthProfile } from './profile';
import { suggestedLevel } from './routine-library';

/** Nivel recomendado según cuántos entrenos lleva y su rango global. */
export async function levelFor(db: DB, userId: string) {
  const [[u], [{ n }]] = await Promise.all([
    db.select({ gender: users.gender }).from(users).where(eq(users.id, userId)).limit(1),
    db.select({ n: sql<number>`count(*)::int` }).from(workouts).where(eq(workouts.userId, userId)),
  ]);
  const p = await strengthProfile(db, userId, u?.gender ?? null, (await currentWeight(db, userId))?.weightKg ?? null);
  return suggestedLevel(Number(n), p.overall?.level ?? null);
}
