import { z } from 'zod';
import { withUser } from '@/lib/api';
import { markMessage } from '@/lib/contact';
import { HttpError } from '@/lib/data';
import { viewerOf } from '@/lib/viewer';

/** Admin: marcar como leído / no leído o borrar un mensaje de contacto. */
export const POST = withUser(async ({ db, userId, req }) => {
  if (!(await viewerOf(db, userId)).isAdmin) throw new HttpError(403, 'Solo admin');
  const { id, action } = z.object({ id: z.number().int().positive(), action: z.enum(['read', 'unread', 'delete']) }).parse(await req.json());
  await markMessage(db, id, action);
});
