import { z } from 'zod';
import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { dismissReports } from '@/lib/posts';
import { viewerOf } from '@/lib/viewer';

/** Admin: descartar reportes ya revisados. */
export const POST = withUser(async ({ db, userId, req }) => {
  if (!(await viewerOf(db, userId)).isAdmin) throw new HttpError(403, 'Solo admin');
  await dismissReports(db, z.object({ ids: z.array(z.number().int().positive()).max(100) }).parse(await req.json()).ids);
});
