import { idParam, withUser } from '@/lib/api';
import { clearDay, setDayTitle } from '@/lib/routine';
import { routineDaySchema } from '@/lib/validation';

type P = { weekday: string };

export const PATCH = withUser<P>(async ({ db, userId, req, params }) => {
  const { title } = routineDaySchema.parse(await req.json());
  await setDayTitle(db, userId, idParam(params.weekday), title);
});

/** Vacía el día (pasa a ser descanso). */
export const DELETE = withUser<P>(async ({ db, userId, params }) => {
  await clearDay(db, userId, idParam(params.weekday));
});
