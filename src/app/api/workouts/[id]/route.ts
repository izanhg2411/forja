import { idParam, withUser } from '@/lib/api';
import { deleteWorkout, getWorkoutDetail, updateWorkout } from '@/lib/data';
import { workoutUpdateSchema } from '@/lib/validation';

type P = { id: string };

export const GET = withUser<P>(async ({ db, userId, params }) => getWorkoutDetail(db, userId, idParam(params.id)));

export const PATCH = withUser<P>(async ({ db, userId, req, params }) => {
  const patch = workoutUpdateSchema.parse(await req.json());
  return { workout: await updateWorkout(db, userId, idParam(params.id), patch) };
});

export const DELETE = withUser<P>(async ({ db, userId, params }) => {
  await deleteWorkout(db, userId, idParam(params.id));
});
