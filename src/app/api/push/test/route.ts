import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { notify } from '@/lib/push';

/** Aviso de prueba, para comprobar que llegan. */
export const POST = withUser(async ({ db, userId }) => {
  const sent = await notify(db, userId, null, { title: '🔔 Avisos activados', body: 'Así te avisaremos de retos, de la liga y de cuándo toca pesarse.', url: '/cuenta#avisos', tag: 'prueba' });
  if (!sent) throw new HttpError(409, 'No se pudo enviar. Desactiva y vuelve a activar los avisos.');
  return { sent };
});
