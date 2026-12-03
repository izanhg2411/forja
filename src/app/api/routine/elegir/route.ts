import { z } from 'zod';
import { withUser } from '@/lib/api';
import { copyCommunityRoutine, applyLibraryRoutine } from '@/lib/routine-catalog';

const schema = z.union([z.object({ slug: z.string().max(60) }), z.object({ ownerId: z.string().uuid() })]);

/** Ponerse una rutina predeterminada o una de la comunidad (sustituye la actual). */
export const POST = withUser(async ({ db, userId, req }) => {
  const body = schema.parse(await req.json());
  return 'slug' in body ? applyLibraryRoutine(db, userId, body.slug) : copyCommunityRoutine(db, userId, body.ownerId);
});
