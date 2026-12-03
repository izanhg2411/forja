import { z } from 'zod';
import { withUser } from '@/lib/api';
import { cancelChallenge, respondChallenge } from '@/lib/challenges';
import { HttpError, todayMadrid } from '@/lib/data';

const schema = z.object({ action: z.enum(['accept', 'decline', 'cancel']) });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Reto no válido');
  const { action } = schema.parse(await req.json());
  if (action === 'cancel') { await cancelChallenge(db, userId, id); return { status: 'cancelled' }; }
  return respondChallenge(db, userId, id, action === 'accept', todayMadrid());
});
