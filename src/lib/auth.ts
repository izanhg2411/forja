import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt, lt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getDb } from '@/db';
import { sessions, users, type User } from '@/db/schema';
import { touchActivity } from './social';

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
export async function startSession(userId: string, days = SESSION_DAYS) {
  const db = await getDb();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + days * 86400000);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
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

export type SessionUser = Pick<User, 'id' | 'name' | 'email' | 'isDemo' | 'isAdmin' | 'onboardedAt'>;

export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, isDemo: users.isDemo, isAdmin: users.isAdmin, onboardedAt: users.onboardedAt, lastActiveAt: users.lastActiveAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const u = rows[0];
  if (!u) return null;
  // «conectado ahora»: se apunta como mucho una vez por minuto
  await touchActivity(db, u.id, u.lastActiveAt).catch(() => {});
  const { lastActiveAt: _l, ...user } = u;
  return user;
}
