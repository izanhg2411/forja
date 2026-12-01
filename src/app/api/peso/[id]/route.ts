import { idParam, withUser } from '@/lib/api';
import { deleteWeight, weightHistory } from '@/lib/body';

export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => {
  await deleteWeight(db, userId, idParam(params.id));
  return { weights: await weightHistory(db, userId) };
});
