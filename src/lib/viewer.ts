import 'server-only';
import { eq } from 'drizzle-orm';
import type { DB } from '@/db';
import { users } from '@/db/schema';
import { HttpError } from './data';

/** Lo que hace falta saber de quien hace la petición para las publicaciones. */
export async function viewerOf(db: DB, userId: string) {
  const [u] = await db.select({ id: users.id, isAdmin: users.isAdmin, isDemo: users.isDemo, birthDate: users.birthDate }).from(users).where(eq(users.id, userId)).limit(1);
  if (!u) throw new HttpError(401, 'Inicia sesión para continuar');
  return u;
}
