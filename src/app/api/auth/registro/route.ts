import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { hashPassword, startSession } from '@/lib/auth';
import { registerSchema } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const input = registerSchema.parse(await req.json());
    const db = await getDb();
    const taken = await db.select({ id: users.id }).from(users).where(eq(sql`lower(${users.email})`, input.email)).limit(1);
    if (taken.length) return json({ error: 'Ya hay una cuenta con ese correo' }, 409);
    const [user] = await db.insert(users).values({
      name: input.name, email: input.email, passwordHash: await hashPassword(input.password),
      // solo en las pruebas automáticas (la variable no existe en producción): cuenta de admin de prueba
      isAdmin: Boolean(process.env.E2E_ADMIN_EMAIL) && input.email === process.env.E2E_ADMIN_EMAIL!.toLowerCase(),
    }).returning({ id: users.id });
    await startSession(user.id);
    return json({ ok: true }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
