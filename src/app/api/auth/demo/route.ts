import { randomBytes } from 'node:crypto';
import { getDb } from '@/db';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { hashPassword, startSession } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { createDemoUser } from '@/lib/demo';
import { tooManyAttempts } from '@/lib/rate-limit';

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (tooManyAttempts(`demo:${ip}`, 10)) return json({ error: 'Demasiadas demos seguidas. Espera unos minutos.' }, 429);
    const db = await getDb();
    // contraseña aleatoria que nadie conoce: a la cuenta demo solo se entra con este botón
    const userId = await createDemoUser(db, todayMadrid(), await hashPassword(randomBytes(24).toString('hex')));
    await startSession(userId, 1);
    return json({ ok: true }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}
