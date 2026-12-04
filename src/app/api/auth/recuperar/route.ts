import { z } from 'zod';
import { getDb } from '@/db';
import { requestReset } from '@/lib/account-mail';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { mailEnabled } from '@/lib/mail';
import { tooManyAttempts } from '@/lib/rate-limit';

/** «He olvidado mi contraseña». Responde siempre lo mismo, exista o no la cuenta. */
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const { email } = z.object({ email: z.string().trim().toLowerCase().email('Escribe un correo válido').max(200) }).parse(await req.json());
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (tooManyAttempts(`reset:${ip}`, 5, 60 * 60 * 1000) || tooManyAttempts(`reset:${email}`, 3, 60 * 60 * 1000)) {
      return json({ error: 'Has pedido varios enlaces seguidos. Espera un rato y mira tu correo (también en spam).' }, 429);
    }
    if (!mailEnabled() && !process.env.MAIL_OUTBOX) return json({ error: 'Ahora mismo no podemos mandar correos. Escríbenos desde Contacto y te ayudamos.' }, 503);
    await requestReset(await getDb(), email);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
