import { z } from 'zod';
import { withUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { getPrefs, hasSubscription, removeSubscription, saveSubscription, setPrefs, vapidKeys } from '@/lib/push';

const subSchema = z.object({
  subscription: z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }) }),
});
const prefsSchema = z.object({ retos: z.boolean(), liga: z.boolean(), peso: z.boolean() }).partial();

/** Clave pública para suscribirse, qué avisos quiere y si tiene algún móvil con avisos. */
export const GET = withUser(async ({ db, userId }) => ({
  publicKey: (await vapidKeys(db)).publicKey, prefs: await getPrefs(db, userId), subscribed: await hasSubscription(db, userId),
}));

/** Activar los avisos en este dispositivo. */
export const POST = withUser(async ({ db, userId, req }) => {
  if ((await getUser())?.isDemo) throw new HttpError(403, 'Crea una cuenta para recibir avisos');
  const { subscription } = subSchema.parse(await req.json());
  if (!subscription.endpoint.startsWith('https://')) throw new HttpError(400, 'Suscripción no válida');
  await saveSubscription(db, userId, subscription);
  return { ok: true };
});

/** Desactivar los avisos en este dispositivo. */
export const DELETE = withUser(async ({ db, userId, req }) => {
  const { endpoint } = z.object({ endpoint: z.string().max(1000) }).parse(await req.json());
  await removeSubscription(db, userId, endpoint);
  return { ok: true };
});

/** Elegir qué avisos quieres. */
export const PATCH = withUser(async ({ db, userId, req }) => ({ prefs: await setPrefs(db, userId, prefsSchema.parse(await req.json())) }));
