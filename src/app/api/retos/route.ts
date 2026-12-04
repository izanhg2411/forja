import { after } from 'next/server';
import { z } from 'zod';
import { withUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { createChallenge, listChallenges } from '@/lib/challenges';
import { HttpError, todayMadrid } from '@/lib/data';
import { challengeNotice } from '@/lib/notices';

const schema = z.object({ opponentId: z.string().uuid(), exerciseId: z.coerce.number().int().positive(), weeks: z.coerce.number().int() });

export const GET = withUser(async ({ db, userId }) => ({ challenges: await listChallenges(db, userId, todayMadrid()) }));

/** Retar a alguien: gana quien más mejore su PR (en %) en ese ejercicio. */
export const POST = withUser(async ({ db, userId, req }) => {
  if ((await getUser())?.isDemo) throw new HttpError(403, 'Crea una cuenta para retar a alguien');
  const c = await createChallenge(db, { id: userId, isAdmin: false }, schema.parse(await req.json()));
  after(() => challengeNotice(db, c.id, 'created'));
  return c;
});
