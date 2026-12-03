import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { users } from '@/db/schema';
import { withUser } from '@/lib/api';
import { SESSION_COOKIE } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { deleteUserMedia } from '@/lib/media';

/** Borra la cuenta y todos sus datos (entrenamientos, series, rutina, ejercicios propios y sesiones). */
export const DELETE = withUser(async ({ db, userId, req }) => {
  if ((await import('@/lib/auth').then((m) => m.getUser()))?.impersonator) throw new HttpError(403, 'Como admin, borra la cuenta desde el panel de admin');
  const body = await req.json().catch(() => ({}));
  if (body?.confirm !== 'BORRAR') throw new HttpError(400, 'Escribe BORRAR para confirmar');
  await deleteUserMedia(db, userId);
  await db.delete(users).where(eq(users.id, userId)); // el resto se borra en cascada
  (await cookies()).delete(SESSION_COOKIE);
});
