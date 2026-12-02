import { idParam, withUser } from '@/lib/api';
import { deleteGoal } from '@/lib/prgoals';

export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => deleteGoal(db, userId, idParam(params.id)));
