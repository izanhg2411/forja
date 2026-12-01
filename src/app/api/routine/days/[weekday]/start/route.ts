import { idParam, withUser } from '@/lib/api';
import { startFromRoutine } from '@/lib/routine';
import { routineStartSchema } from '@/lib/validation';

export const POST = withUser<{ weekday: string }>(async ({ db, userId, req, params }) => {
  const { date } = routineStartSchema.parse(await req.json());
  return { workout: await startFromRoutine(db, userId, idParam(params.weekday), date) };
});
