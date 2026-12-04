import { eq, sql } from 'drizzle-orm';
import { after } from 'next/server';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { hashPassword, startSession } from '@/lib/auth';
import { registerSchema } from '@/lib/validation';
import { sendWelcome } from '@/lib/account-mail';
import { TAKEN, isUsernameClash, usernameFree } from '@/lib/usernames';

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const input = registerSchema.parse(await req.json());
    const db = await getDb();
    const taken = await db.select({ id: users.id }).from(users).where(eq(sql`lower(${users.email})`, input.email)).limit(1);
    if (taken.length) return json({ error: 'Ya hay una cuenta con ese correo' }, 409);
    if (!(await usernameFree(db, input.username))) return json({ error: TAKEN }, 409);
    const [user] = await db.insert(users).values({
      name: input.name, username: input.username, email: input.email, passwordHash: await hashPassword(input.password),
      // solo en las pruebas automáticas (la variable no existe en producción): cuenta de admin de prueba
      isAdmin: Boolean(process.env.E2E_ADMIN_EMAIL) && input.email === process.env.E2E_ADMIN_EMAIL!.toLowerCase(),
    }).returning({ id: users.id });
    await startSession(user.id);
    // correo de bienvenida con el enlace para confirmar el correo (después de responder)
    after(() => sendWelcome(db, { id: user.id, name: input.name, email: input.email }).catch((e) => console.error('bienvenida', e)));
    return json({ ok: true }, 201);
  } catch (e) {
    if (isUsernameClash(e)) return json({ error: TAKEN }, 409);
    return errorResponse(e);
  }
}
