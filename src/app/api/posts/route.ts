import { z } from 'zod';
import { withUser } from '@/lib/api';
import { HttpError, todayMadrid } from '@/lib/data';
import { createPost } from '@/lib/posts';
import { tooManyAttempts } from '@/lib/rate-limit';
import { viewerOf } from '@/lib/viewer';
import { POST_KINDS } from '@/db/schema';

const schema = z.object({
  kind: z.enum(POST_KINDS),
  caption: z.string().max(1000, 'Máximo 1000 caracteres').default(''),
  mediaType: z.enum(['image', 'video']).nullable().default(null),
  mediaUrl: z.string().max(1_500_000).nullable().default(null),
  exerciseId: z.coerce.number().int().positive().nullable().optional(),
  ageOk: z.boolean().optional(),
});

export const POST = withUser(async ({ db, userId, req }) => {
  if (tooManyAttempts(`post:${userId}`, 20, 60 * 60 * 1000)) throw new HttpError(429, 'Has publicado mucho en poco tiempo. Espera un rato.');
  return createPost(db, await viewerOf(db, userId), todayMadrid(), schema.parse(await req.json()));
});
