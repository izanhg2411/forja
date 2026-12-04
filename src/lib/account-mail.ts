import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { emailTokens, sessions, users } from '@/db/schema';
import { HttpError } from './data';
import { sendMail } from './mail';
import { SITE_URL } from './site';

const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const HOURS = { verify: 72, reset: 1 } as const;

/** Crea un enlace de un solo uso (y borra los anteriores del mismo tipo). Devuelve el token en claro. */
export async function createToken(db: DB, userId: string, kind: 'verify' | 'reset') {
  await db.delete(emailTokens).where(and(eq(emailTokens.userId, userId), eq(emailTokens.kind, kind)));
  const token = randomBytes(32).toString('base64url');
  await db.insert(emailTokens).values({ id: hash(token), userId, kind, expiresAt: new Date(Date.now() + HOURS[kind] * 3600000) });
  return token;
}

/** Gasta un enlace: devuelve el usuario si es válido y no ha caducado; si no, null. */
export async function useToken(db: DB, token: string, kind: 'verify' | 'reset') {
  if (!token || token.length > 100) return null;
  const [row] = await db.delete(emailTokens).where(and(eq(emailTokens.id, hash(token)), eq(emailTokens.kind, kind), gt(emailTokens.expiresAt, new Date()))).returning();
  return row?.userId ?? null;
}

/** Correo de bienvenida con el enlace para confirmar el correo. */
export async function sendWelcome(db: DB, user: { id: string; name: string; email: string }) {
  const token = await createToken(db, user.id, 'verify');
  return sendMail({
    to: user.email,
    subject: `¡Bienvenido a IronRivals, ${user.name.split(' ')[0]}! Confirma tu correo`,
    title: `¡Gracias por unirte, ${user.name.split(' ')[0]}! 💪`,
    paragraphs: [
      'Ya tienes tu cuenta de IronRivals: apunta tus series, mira cómo suben tus rangos, reta a tus amigos y compite en la liga semanal.',
      'Confirma que este correo es tuyo para poder recuperar la cuenta si algún día olvidas la contraseña.',
    ],
    button: { text: 'Confirmar mi correo', url: `${SITE_URL}/verificar?token=${token}` },
    footer: 'Consejo: añade IronRivals a la pantalla de inicio del móvil y activa los avisos para enterarte de retos y de la liga. Si no has creado esta cuenta, ignora este correo.',
  });
}

/** Vuelve a mandar el enlace de confirmación. */
export async function resendVerification(db: DB, userId: string) {
  const [u] = await db.select({ id: users.id, name: users.name, email: users.email, verified: users.emailVerifiedAt }).from(users).where(eq(users.id, userId));
  if (!u) throw new HttpError(404, 'Usuario no encontrado');
  if (u.verified) return { already: true };
  const token = await createToken(db, u.id, 'verify');
  await sendMail({
    to: u.email, subject: 'Confirma tu correo en IronRivals', title: 'Confirma tu correo',
    paragraphs: [`Hola, ${u.name.split(' ')[0]}. Toca el botón para confirmar que este correo es tuyo.`],
    button: { text: 'Confirmar mi correo', url: `${SITE_URL}/verificar?token=${token}` },
    footer: 'El enlace caduca en 3 días. Si no lo has pedido tú, ignora este correo.',
  });
  return { already: false };
}

export async function verifyEmail(db: DB, token: string) {
  const userId = await useToken(db, token, 'verify');
  if (!userId) return false;
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
  return true;
}

/** «He olvidado mi contraseña»: si el correo existe, manda el enlace. No dice si existe o no. */
export async function requestReset(db: DB, email: string) {
  const [u] = await db.select({ id: users.id, name: users.name, email: users.email, isDemo: users.isDemo }).from(users).where(eq(sql`lower(${users.email})`, email.toLowerCase()));
  if (!u || u.isDemo) return;
  const token = await createToken(db, u.id, 'reset');
  await sendMail({
    to: u.email, subject: 'Cambia tu contraseña de IronRivals', title: 'Nueva contraseña',
    paragraphs: [`Hola, ${u.name.split(' ')[0]}. Alguien (seguramente tú) ha pedido cambiar la contraseña de tu cuenta.`, 'Toca el botón para elegir una nueva. El enlace sirve una vez y caduca en 1 hora.'],
    button: { text: 'Elegir nueva contraseña', url: `${SITE_URL}/recuperar/nueva?token=${token}` },
    footer: 'Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.',
  });
}

/** Cambia la contraseña con el enlace del correo. Cierra todas las sesiones abiertas y confirma el correo. */
export async function resetPassword(db: DB, token: string, passwordHash: string) {
  const userId = await useToken(db, token, 'reset');
  if (!userId) throw new HttpError(400, 'El enlace no vale o ha caducado. Pide otro.');
  await db.update(users).set({ passwordHash, emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` }).where(eq(users.id, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId));
  return userId;
}
