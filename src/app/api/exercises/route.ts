import { withUser } from '@/lib/api';
import { createExercise, listExercises } from '@/lib/data';
import { exerciseCreateSchema } from '@/lib/validation';

export const GET = withUser(async ({ db, userId }) => ({ exercises: await listExercises(db, userId) }));

export const POST = withUser(async ({ db, userId, req }) => {
  const input = exerciseCreateSchema.parse(await req.json());
  return { exercise: await createExercise(db, userId, input) };
});
