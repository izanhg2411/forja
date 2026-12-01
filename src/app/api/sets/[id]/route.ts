import { idParam, withUser } from '@/lib/api';
import { deleteSet } from '@/lib/data';

export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => {
  await deleteSet(db, userId, idParam(params.id));
});
