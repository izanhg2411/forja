import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { users } from '@/db/schema';
import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { bestPerExercise } from '@/lib/profile';
import { BODY_MUSCLES } from '@/lib/strength';

const body = z.object({ muscle: z.enum(BODY_MUSCLES), exerciseId: z.number().int().positive().nullable() });

/** Elegir qué marca representa a un músculo en «Cuerpo y rangos» (null = que elija la app). */
export const PATCH = withUser(async ({ db, userId, req }) => {
  const { muscle, exerciseId } = body.parse(await req.json());
  if (exerciseId != null && !(await bestPerExercise(db, userId)).some((b) => b.exerciseId === exerciseId && b.muscle === muscle)) {
    throw new HttpError(400, 'Esa marca no es tuya o no es de ese músculo');
  }
  const [u] = await db.select({ picks: users.rankPicks }).from(users).where(eq(users.id, userId));
  const picks = { ...(u?.picks ?? {}) };
  if (exerciseId == null) delete picks[muscle]; else picks[muscle] = exerciseId;
  await db.update(users).set({ rankPicks: picks }).where(eq(users.id, userId));
  return { ok: true };
});
