import 'server-only';
import { cache } from 'react';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt, lt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getDb } from '@/db';
import { sessions, users, type User } from '@/db/schema';
import { touchActivity } from './social';

// el nombre viene de cuando la app se llamaba Forja; se mantiene para no cerrar la sesión a nadie
export const SESSION_COOKIE = 'forja_session';
const SESSION_DAYS = 30;

const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

/** Crea una sesión y deja la cookie puesta. En la base de datos solo se guarda el hash del token. */
export async function startSession(userId: string, days = SESSION_DAYS, impersonatorId: string | null = null) {
  const db = await getDb();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + days * 86400000);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt, impersonatorId });
  // limpieza ligera de sesiones caducadas de este usuario
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = Pick<User, 'id' | 'name' | 'email' | 'isDemo' | 'isAdmin' | 'onboardedAt'> & {
  /** Admin que está dentro de esta cuenta (si lo hay). */
  impersonator: { id: string; name: string } | null;
};

/** Quién eres. Con cache(): en una misma carga de página la consulta se hace una sola vez (el marco y la página la comparten). */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, isDemo: users.isDemo, isAdmin: users.isAdmin, onboardedAt: users.onboardedAt, lastActiveAt: users.lastActiveAt, impersonatorId: sessions.impersonatorId })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const u = rows[0];
  if (!u) return null;
  const { lastActiveAt, impersonatorId, ...user } = u;
  let impersonator: SessionUser['impersonator'] = null;
  if (impersonatorId) {
    const [a] = await db.select({ id: users.id, name: users.name, isAdmin: users.isAdmin }).from(users).where(eq(users.id, impersonatorId)).limit(1);
    if (!a?.isAdmin) return null; // si ya no es admin, la sesión deja de valer
    impersonator = { id: a.id, name: a.name };
  } else {
    // «conectado ahora»: se apunta como mucho una vez por minuto (no si es el admin quien está dentro)
    await touchActivity(db, u.id, lastActiveAt).catch(() => {});
  }
  return { ...user, impersonator };
});

/** Admin: entrar en la cuenta de otro usuario (2 horas como máximo). */
export async function impersonate(admin: SessionUser, targetId: string) {
  if (!admin.isAdmin || admin.impersonator) throw new Error('No permitido');
  const db = await getDb();
  const [t] = await db.select({ id: users.id, isAdmin: users.isAdmin, name: users.name }).from(users).where(eq(users.id, targetId)).limit(1);
  if (!t) throw new Error('Ese usuario no existe');
  if (t.isAdmin) throw new Error('No se puede entrar en la cuenta de otro admin');
  await endSession();
  await startSession(t.id, 2 / 24, admin.id);
  console.log(`[admin] ${admin.id} entra en la cuenta de ${t.id}`);
  return t;
}

/** Salir de la cuenta del usuario y volver a la del admin. */
export async function stopImpersonating(user: SessionUser) {
  if (!user.impersonator) throw new Error('No estás dentro de otra cuenta');
  const adminId = user.impersonator.id;
  await endSession();
  await startSession(adminId);
  return user.id;
}
