import { z } from 'zod';
import { withUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { follow, followState, removeFollower, respondFollower, unfollow } from '@/lib/social';

const body = z.object({ action: z.enum(['follow', 'unfollow', 'accept', 'reject', 'remove']) });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new HttpError(400, 'Usuario no válido');
  if ((await getUser())?.isDemo) throw new HttpError(403, 'Las cuentas de demostración no pueden seguir a nadie. Crea una cuenta para hacerlo.');
  const { action } = body.parse(await req.json());
  switch (action) {
    case 'follow': return { state: await follow(db, userId, params.id) };
    case 'unfollow': await unfollow(db, userId, params.id); return { state: 'none' };
    case 'accept': await respondFollower(db, userId, params.id, true); break;
    case 'reject': await respondFollower(db, userId, params.id, false); break;
    case 'remove': await removeFollower(db, userId, params.id); break;
  }
  return { state: await followState(db, userId, params.id) };
});
