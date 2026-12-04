import { after } from 'next/server';
import { z } from 'zod';
import { withUser } from '@/lib/api';
import { cancelChallenge, respondChallenge } from '@/lib/challenges';
import { HttpError, todayMadrid } from '@/lib/data';
import { challengeNotice } from '@/lib/notices';

const schema = z.object({ action: z.enum(['accept', 'decline', 'cancel']) });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Reto no válido');
  const { action } = schema.parse(await req.json());
  if (action === 'cancel') { await cancelChallenge(db, userId, id); return { status: 'cancelled' }; }
  const r = await respondChallenge(db, userId, id, action === 'accept', todayMadrid());
  if (r.status === 'active') after(() => challengeNotice(db, id, 'accepted'));
  return r;
});
