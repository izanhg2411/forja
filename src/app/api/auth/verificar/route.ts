import { resendVerification } from '@/lib/account-mail';
import { withUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { tooManyAttempts } from '@/lib/rate-limit';

/** Volver a mandar el correo de confirmación. */
export const POST = withUser(async ({ db, userId }) => {
  if ((await getUser())?.isDemo) throw new HttpError(403, 'Las cuentas de prueba no tienen correo');
  if (tooManyAttempts(`verify:${userId}`, 3, 60 * 60 * 1000)) throw new HttpError(429, 'Ya te lo hemos mandado varias veces. Mira en spam o espera un rato.');
  return resendVerification(db, userId);
});
