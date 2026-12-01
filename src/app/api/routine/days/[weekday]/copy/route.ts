import { idParam, withUser } from '@/lib/api';
import { copyDay } from '@/lib/routine';
import { routineCopySchema } from '@/lib/validation';

export const POST = withUser<{ weekday: string }>(async ({ db, userId, req, params }) => {
  const { from } = routineCopySchema.parse(await req.json());
  await copyDay(db, userId, from, idParam(params.weekday));
});
