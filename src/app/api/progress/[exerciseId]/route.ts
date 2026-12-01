import { idParam, withUser } from '@/lib/api';
import { exerciseProgress } from '@/lib/data';

export const GET = withUser<{ exerciseId: string }>(async ({ db, userId, params }) =>
  exerciseProgress(db, userId, idParam(params.exerciseId)));
