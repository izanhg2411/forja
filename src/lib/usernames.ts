import { and, eq, ne, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { users } from '@/db/schema';
import { HttpError } from './data';

/** Nombres que no puede coger nadie (para que nadie se haga pasar por la app). */
const RESERVED = new Set(['admin', 'administrador', 'ironrivals', 'iron_rivals', 'soporte', 'ayuda', 'contacto', 'moderador', 'root', 'sistema', 'demo']);

export const TAKEN = 'Ese nombre de usuario ya existe. Los nombres de usuario no se pueden repetir: prueba con otro.';

/** ¿Está libre ese @usuario? (sin contar el tuyo, si ya lo tienes). */
export async function usernameFree(db: DB, username: string, exceptUserId?: string) {
  if (RESERVED.has(username)) return false;
  const [row] = await db.select({ id: users.id }).from(users)
    .where(and(eq(sql`lower(${users.username})`, username.toLowerCase()), exceptUserId ? ne(users.id, exceptUserId) : undefined)).limit(1);
  return !row;
}

export async function assertUsernameFree(db: DB, username: string, exceptUserId?: string) {
  if (!(await usernameFree(db, username, exceptUserId))) throw new HttpError(409, TAKEN);
}

/** Si dos personas lo piden a la vez, el índice único de la base de datos frena a la segunda. */
export function isUsernameClash(e: unknown) {
  const msg = String((e as { message?: string; cause?: { message?: string } })?.cause?.message ?? (e as Error)?.message ?? '');
  return msg.includes('users_username_idx');
}
