import { z } from 'zod';
import { withUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { removeFriend, respondRequest, sendRequest } from '@/lib/social';

const body = z.object({ action: z.enum(['add', 'accept', 'reject', 'remove']) });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new HttpError(400, 'Usuario no válido');
  if ((await getUser())?.isDemo) throw new HttpError(403, 'Las cuentas de demostración no pueden añadir amigos. Crea una cuenta para hacerlo.');
  const { action } = body.parse(await req.json());
  switch (action) {
    case 'add': return { state: await sendRequest(db, userId, params.id) };
    case 'accept': await respondRequest(db, userId, params.id, true); return { state: 'friends' };
    case 'reject': await respondRequest(db, userId, params.id, false); return { state: 'none' };
    case 'remove': await removeFriend(db, userId, params.id); return { state: 'none' };
  }
});
