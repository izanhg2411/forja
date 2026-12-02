import { withUser } from '@/lib/api';
import { loadCoach } from '@/lib/coach';
import { todayMadrid } from '@/lib/data';
import { userStreak } from '@/lib/social';

/** Datos para la tarjeta de compartir: racha y la próxima subida de rango con fecha. */
export const GET = withUser(async ({ db, userId }) => {
  const today = todayMadrid();
  const [streak, coach] = await Promise.all([userStreak(db, userId, today), loadCoach(db, userId, today)]);
  const up = coach.report.ups.find((u) => u.eta) ?? coach.report.ups[0] ?? null;
  return {
    streak: streak.current,
    next: up && { muscle: up.muscle, rank: up.to.label, color: up.to.color, weight: up.target.weight, reps: up.target.reps, exercise: up.exercise, eta: up.eta },
  };
});
