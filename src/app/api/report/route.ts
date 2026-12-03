import { z } from 'zod';
import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { report } from '@/lib/posts';
import { tooManyAttempts } from '@/lib/rate-limit';
import { viewerOf } from '@/lib/viewer';

const schema = z.object({ postId: z.coerce.number().int().positive().nullable().optional(), commentId: z.coerce.number().int().positive().nullable().optional(), reason: z.string().max(300).default('') });

export const POST = withUser(async ({ db, userId, req }) => {
  if (tooManyAttempts(`report:${userId}`, 20, 60 * 60 * 1000)) throw new HttpError(429, 'Demasiados reportes seguidos');
  await report(db, await viewerOf(db, userId), schema.parse(await req.json()));
});
