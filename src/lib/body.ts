import { and, asc, desc, eq } from 'drizzle-orm';
import type { DB } from '@/db';
import { bodyWeights, users } from '@/db/schema';
import { HttpError } from './data';
import { acceptAllPending } from './social';
import { assertUsernameFree, isUsernameClash, TAKEN } from './usernames';

export type Gender = 'hombre' | 'mujer' | 'otro';

/** Edad cumplida a fecha de hoy. */
export function ageOn(birthDate: string | null, today: string) {
  if (!birthDate) return null;
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0);
}

export async function weightHistory(db: DB, userId: string) {
  return db.select({ id: bodyWeights.id, date: bodyWeights.date, weightKg: bodyWeights.weightKg }).from(bodyWeights)
    .where(eq(bodyWeights.userId, userId)).orderBy(asc(bodyWeights.date));
}

export async function currentWeight(db: DB, userId: string) {
  const [w] = await db.select({ weightKg: bodyWeights.weightKg, date: bodyWeights.date }).from(bodyWeights)
    .where(eq(bodyWeights.userId, userId)).orderBy(desc(bodyWeights.date)).limit(1);
  return w ?? null;
}

/** Apunta el peso de un día (si ya había uno ese día, lo sustituye). */
export async function logWeight(db: DB, userId: string, date: string, weightKg: number) {
  await db.insert(bodyWeights).values({ userId, date, weightKg })
    .onConflictDoUpdate({ target: [bodyWeights.userId, bodyWeights.date], set: { weightKg } });
}

export async function deleteWeight(db: DB, userId: string, id: number) {
  const r = await db.delete(bodyWeights).where(and(eq(bodyWeights.id, id), eq(bodyWeights.userId, userId))).returning({ id: bodyWeights.id });
  if (!r.length) throw new HttpError(404, 'Ese registro de peso no existe');
}

export type ProfileInput = {
  username?: string;
  gender?: Gender | null; birthDate?: string | null; heightCm?: number | null;
  isPrivate?: boolean; showBodyStats?: boolean; name?: string; gym?: string | null; avatar?: string | null; instagram?: string | null; tiktok?: string | null;
};

export async function updateProfile(db: DB, userId: string, input: ProfileInput, opts: { onboard?: boolean } = {}) {
  const [before] = await db.select({ isPrivate: users.isPrivate }).from(users).where(eq(users.id, userId));
  if (input.username !== undefined) await assertUsernameFree(db, input.username, userId);
  await db.update(users).set({
    ...(input.name !== undefined && { name: input.name }),
    ...(input.username !== undefined && { username: input.username }),
    ...(input.gender !== undefined && { gender: input.gender }),
    ...(input.birthDate !== undefined && { birthDate: input.birthDate }),
    ...(input.heightCm !== undefined && { heightCm: input.heightCm }),
    ...(input.isPrivate !== undefined && { isPrivate: input.isPrivate }),
    ...(input.showBodyStats !== undefined && { showBodyStats: input.showBodyStats }),
    ...(input.gym !== undefined && { gym: input.gym }),
    ...(input.avatar !== undefined && { avatar: input.avatar }),
    ...(input.instagram !== undefined && { instagram: input.instagram }),
    ...(input.tiktok !== undefined && { tiktok: input.tiktok }),
    ...(opts.onboard && { onboardedAt: new Date() }),
  }).where(eq(users.id, userId)).catch((e) => { throw isUsernameClash(e) ? new HttpError(409, TAKEN) : e; });
  // de privada a pública: quien estaba esperando pasa a seguirte
  if (before?.isPrivate && input.isPrivate === false) await acceptAllPending(db, userId);
}
