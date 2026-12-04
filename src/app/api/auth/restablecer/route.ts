import { z } from 'zod';
import { getDb } from '@/db';
import { resetPassword } from '@/lib/account-mail';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { hashPassword, startSession } from '@/lib/auth';
import { tooManyAttempts } from '@/lib/rate-limit';

const schema = z.object({ token: z.string().min(10).max(100), password: z.string().min(8, 'La contraseña necesita al menos 8 caracteres').max(200) });

/** Nueva contraseña con el enlace del correo: cierra las demás sesiones y entra. */
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (tooManyAttempts(`restablecer:${ip}`, 10)) return json({ error: 'Demasiados intentos. Espera un rato.' }, 429);
    const { token, password } = schema.parse(await req.json());
    const userId = await resetPassword(await getDb(), token, await hashPassword(password));
    await startSession(userId);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
