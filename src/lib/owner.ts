import { createHash } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { routineItems, routineDays, routines, users } from '@/db/schema';
import { applyTemplate } from './routine';
import { OWNER_ROUTINE } from './templates';

// Hash SHA-256 del correo del dueño de la app (no se guarda el correo en el código, que es público).
// Se puede cambiar con la variable de entorno ADMIN_EMAIL.
const OWNER_EMAIL_SHA256 = '04ec7b6aed45807af2e62bc06c583f820fca67c0be32f75a360648ef4d8d9dc4';

const sha = (s: string) => createHash('sha256').update(s.trim().toLowerCase()).digest('hex');

export function isOwnerEmail(email: string) {
  const env = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return env ? email.trim().toLowerCase() === env : sha(email) === OWNER_EMAIL_SHA256;
}

/**
 * Se ejecuta en cada despliegue: marca como admin la cuenta del dueño (si ya existe)
 * y, la primera vez, le carga su rutina. No toca nada si la cuenta aún no existe.
 */
export async function setupOwner(db: DB) {
  const all = await db.select({ id: users.id, email: users.email, isAdmin: users.isAdmin }).from(users).where(eq(users.isDemo, false));
  const owner = all.find((u) => isOwnerEmail(u.email));
  if (!owner) return 'sin cuenta del dueño todavía';
  if (!owner.isAdmin) await db.update(users).set({ isAdmin: true }).where(eq(users.id, owner.id));
  const [{ n }] = await db.select({ n: sql<number>`count(${routineItems.id})::int` }).from(routines)
    .leftJoin(routineDays, eq(routineDays.routineId, routines.id)).leftJoin(routineItems, eq(routineItems.dayId, routineDays.id))
    .where(eq(routines.userId, owner.id));
  if (!Number(n)) { await applyTemplate(db, owner.id, OWNER_ROUTINE); return 'admin y rutina cargados'; }
  return 'admin al día';
}
