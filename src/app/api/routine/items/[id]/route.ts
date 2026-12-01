import { idParam, withUser } from '@/lib/api';
import { removeRoutineItem, updateRoutineItem } from '@/lib/routine';
import { routineItemUpdateSchema } from '@/lib/validation';

type P = { id: string };

export const PATCH = withUser<P>(async ({ db, userId, req, params }) => {
  await updateRoutineItem(db, userId, idParam(params.id), routineItemUpdateSchema.parse(await req.json()));
});

export const DELETE = withUser<P>(async ({ db, userId, params }) => {
  await removeRoutineItem(db, userId, idParam(params.id));
});
