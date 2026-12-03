import { z } from 'zod';
import { idParam, withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { addComment } from '@/lib/posts';
import { tooManyAttempts } from '@/lib/rate-limit';
import { viewerOf } from '@/lib/viewer';

const schema = z.object({ body: z.string().min(1, 'Escribe algo').max(1000, 'Máximo 1000 caracteres'), parentId: z.coerce.number().int().positive().nullable().default(null) });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  if (tooManyAttempts(`comment:${userId}`, 60, 60 * 60 * 1000)) throw new HttpError(429, 'Demasiados comentarios seguidos. Espera un rato.');
  const { body, parentId } = schema.parse(await req.json());
  return addComment(db, await viewerOf(db, userId), idParam(params.id), body, parentId);
});
