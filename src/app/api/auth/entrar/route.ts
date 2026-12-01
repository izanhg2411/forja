import { eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { startSession, verifyPassword } from '@/lib/auth';
import { tooManyAttempts } from '@/lib/rate-limit';
import { loginSchema } from '@/lib/validation';

// hash de relleno para tardar lo mismo exista o no el correo
const DUMMY = '$2b$10$wz/0cQ3IJL5jKK0TMuNHJOKfeDClrzpNYdYkEQQz1hnEJ2HXZ72fq';

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const input = loginSchema.parse(await req.json());
    if (tooManyAttempts(`login:${input.email}`)) {
      return json({ error: 'Demasiados intentos. Espera unos minutos.' }, 429);
    }
    const db = await getDb();
    const [user] = await db.select().from(users).where(eq(sql`lower(${users.email})`, input.email)).limit(1);
    const ok = await verifyPassword(input.password, user?.passwordHash ?? DUMMY);
    if (!user || !ok) return json({ error: 'Correo o contraseña incorrectos' }, 401);
    await startSession(user.id);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
