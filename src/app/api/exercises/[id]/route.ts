import { idParam, withUser } from '@/lib/api';
import { deleteExercise } from '@/lib/data';

export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => {
  await deleteExercise(db, userId, idParam(params.id));
});
