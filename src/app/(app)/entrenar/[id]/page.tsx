import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { WorkoutLogger } from '@/components/WorkoutLogger';
import { getUser } from '@/lib/auth';
import { getWorkoutDetail, HttpError, lastSetsByExercise, listExercises } from '@/lib/data';
import { planForWorkout } from '@/lib/routine';

export const metadata: Metadata = { title: 'Entrenamiento' };

export default async function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const user = (await getUser())!;
  const db = await getDb();
  try {
    const [detail, exercises, last] = await Promise.all([
      getWorkoutDetail(db, user.id, id), listExercises(db, user.id), lastSetsByExercise(db, user.id, id),
    ]);
    const plan = await planForWorkout(db, user.id, id, detail.workout.routineDayId);
    return <WorkoutLogger initial={detail} exercises={exercises} last={last} plan={plan?.items ?? null} />;
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
}
