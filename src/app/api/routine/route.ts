import { withUser } from '@/lib/api';
import { ensureRoutine, getRoutine } from '@/lib/routine';

export const GET = withUser(async ({ db, userId }) => ({ routine: await getRoutine(db, userId) }));

/** Crea la rutina vacía (7 días de descanso) si no existe. */
export const POST = withUser(async ({ db, userId }) => {
  await ensureRoutine(db, userId);
  return { routine: await getRoutine(db, userId) };
});
