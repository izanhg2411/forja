import { idParam, withUser } from '@/lib/api';
import { addSet } from '@/lib/data';
import { setCreateSchema } from '@/lib/validation';

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  const input = setCreateSchema.parse(await req.json());
  return { set: await addSet(db, userId, idParam(params.id), input) };
});
