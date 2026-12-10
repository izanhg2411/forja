import { withUser } from '@/lib/api';
import { listWorkouts, startWorkout } from '@/lib/data';
import { workoutCreateSchema } from '@/lib/validation';

export const GET = withUser(async ({ db, userId }) => ({ workouts: await listWorkouts(db, userId) }));

export const POST = withUser(async ({ db, userId, req }) => {
  const input = workoutCreateSchema.parse(await req.json());
  return { workout: await startWorkout(db, userId, input) };
});
