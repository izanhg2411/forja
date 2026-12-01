import { idParam, withUser } from '@/lib/api';
import { finishWorkout } from '@/lib/review';

/** Terminar el entrenamiento: devuelve la nota del 1 al 10 y la valoración. */
export const POST = withUser<{ id: string }>(async ({ db, userId, params }) => ({ review: await finishWorkout(db, userId, idParam(params.id)) }));
