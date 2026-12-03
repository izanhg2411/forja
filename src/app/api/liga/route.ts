import { withUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { joinLeague, leaveLeague } from '@/lib/league';

/** Apuntarse a la liga semanal (es opcional: tu nombre y puntos los ve tu división). */
export const POST = withUser(async ({ db, userId }) => {
  if ((await getUser())?.isDemo) throw new HttpError(403, 'Crea una cuenta para entrar en la liga');
  await joinLeague(db, userId);
});
export const DELETE = withUser(async ({ db, userId }) => { await leaveLeague(db, userId); });
