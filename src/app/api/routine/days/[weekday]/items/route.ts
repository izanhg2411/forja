import { idParam, withUser } from '@/lib/api';
import { addRoutineItem } from '@/lib/routine';
import { routineItemCreateSchema } from '@/lib/validation';

export const POST = withUser<{ weekday: string }>(async ({ db, userId, req, params }) => {
  const input = routineItemCreateSchema.parse(await req.json());
  return { item: await addRoutineItem(db, userId, idParam(params.weekday), input) };
});
