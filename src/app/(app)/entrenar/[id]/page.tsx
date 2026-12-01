import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { WorkoutLogger } from '@/components/WorkoutLogger';
import { getUser } from '@/lib/auth';
import { getWorkoutDetail, HttpError, lastSetsByExercise, listExercises } from '@/lib/data';
import { planForWorkout } from '@/lib/routine';
import { goalText } from '@/lib/goals';
import { goalsForWorkout } from '@/lib/review';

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
    const [plan, goals] = await Promise.all([
      planForWorkout(db, user.id, id, detail.workout.routineDayId),
      goalsForWorkout(db, user.id, id, detail.workout.routineDayId, detail.workout.date),
    ]);
    const goalById = new Map((goals ?? []).map((g) => [g.exerciseId, g]));
    const planWithGoals = plan?.items.map((p) => {
      const g = goalById.get(p.exerciseId);
      const s = g?.suggestion;
      return { ...p, goal: g ? goalText(g) : null, target: s && s.reason !== 'primera' ? { weight: s.weight, reps: s.reps, up: s.reason === 'subir' } : null };
    }) ?? null;
    return <WorkoutLogger initial={detail} exercises={exercises} last={last} plan={planWithGoals} review={detail.workout.review ?? null} />;
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
}
