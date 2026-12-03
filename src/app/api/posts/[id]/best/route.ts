import { z } from 'zod';
import { idParam, withUser } from '@/lib/api';
import { setBest } from '@/lib/posts';

const schema = z.object({ commentId: z.coerce.number().int().positive().nullable() });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  await setBest(db, userId, idParam(params.id), schema.parse(await req.json()).commentId);
});
