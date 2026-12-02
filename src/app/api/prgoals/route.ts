import { withUser } from '@/lib/api';
import { todayMadrid } from '@/lib/data';
import { createGoal } from '@/lib/prgoals';
import { prGoalSchema } from '@/lib/validation';

/** Crea un objetivo de PR. Sin fecha, la app elige el día lógico (el que ese ejercicio va primero en tu rutina). */
export const POST = withUser(async ({ db, userId, req }) => createGoal(db, userId, todayMadrid(), prGoalSchema.parse(await req.json())));
