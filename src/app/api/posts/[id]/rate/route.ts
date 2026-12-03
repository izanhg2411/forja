import { z } from 'zod';
import { idParam, withUser } from '@/lib/api';
import { ratePost } from '@/lib/posts';
import { viewerOf } from '@/lib/viewer';

const schema = z.object({ score: z.coerce.number().int().min(1, 'Del 1 al 10').max(10, 'Del 1 al 10') });

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  await ratePost(db, await viewerOf(db, userId), idParam(params.id), schema.parse(await req.json()).score);
});
