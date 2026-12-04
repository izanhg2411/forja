import { and, eq, inArray } from 'drizzle-orm';
import webpush from 'web-push';
import type { DB } from '@/db';
import { appKeys, notifyPrefs, pushSubscriptions } from '@/db/schema';
import { SITE_URL } from './site';

export type NotifyKind = 'retos' | 'liga' | 'peso';
export type Notice = { title: string; body: string; url: string; tag?: string };
type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };
type Sender = (sub: Sub, payload: string, keys: { publicKey: string; privateKey: string }) => Promise<unknown>;

const defaultSender: Sender = (sub, payload, k) =>
  webpush.sendNotification(sub, payload, { vapidDetails: { subject: SITE_URL, publicKey: k.publicKey, privateKey: k.privateKey }, TTL: 60 * 60 * 24 });
let sender: Sender = defaultSender;
/** Para las pruebas: cambiar el envío real por uno falso. */
export function setPushSender(s: Sender | null) { sender = s ?? defaultSender; }

/**
 * Claves VAPID para firmar los avisos. Si están en las variables de entorno se usan esas;
 * si no, la app las genera la primera vez y las guarda en la base de datos (nunca en el código).
 */
export async function vapidKeys(db: DB) {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  const read = async () => {
    const rows = await db.select().from(appKeys).where(inArray(appKeys.name, ['vapid_public', 'vapid_private']));
    const pub = rows.find((r) => r.name === 'vapid_public')?.value, priv = rows.find((r) => r.name === 'vapid_private')?.value;
    return pub && priv ? { publicKey: pub, privateKey: priv } : null;
  };
  const have = await read();
  if (have) return have;
  const k = webpush.generateVAPIDKeys();
  // si dos peticiones las generan a la vez, se queda la primera
  await db.insert(appKeys).values([{ name: 'vapid_public', value: k.publicKey }, { name: 'vapid_private', value: k.privateKey }]).onConflictDoNothing();
  return (await read())!;
}

export async function getPrefs(db: DB, userId: string) {
  const [p] = await db.select().from(notifyPrefs).where(eq(notifyPrefs.userId, userId));
  return { retos: p?.retos ?? true, liga: p?.liga ?? true, peso: p?.peso ?? true };
}

export async function setPrefs(db: DB, userId: string, prefs: Partial<Record<NotifyKind, boolean>>) {
  await db.insert(notifyPrefs).values({ userId, ...prefs }).onConflictDoUpdate({ target: notifyPrefs.userId, set: prefs });
  return getPrefs(db, userId);
}

export async function saveSubscription(db: DB, userId: string, sub: Sub) {
  // el mismo móvil puede pasar a otra cuenta: el aviso va a quien lo activó por última vez
  await db.insert(pushSubscriptions).values({ userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
}

export async function removeSubscription(db: DB, userId: string, endpoint: string) {
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

export async function hasSubscription(db: DB, userId: string) {
  const [s] = await db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId)).limit(1);
  return !!s;
}

/**
 * Envía un aviso a todos los dispositivos del usuario, si tiene ese tipo de aviso activado.
 * Nunca lanza: un aviso que falla no debe romper lo que el usuario estaba haciendo.
 * Devuelve a cuántos dispositivos llegó.
 */
export async function notify(db: DB, userId: string, kind: NotifyKind | null, n: Notice) {
  try {
    if (kind && !(await getPrefs(db, userId))[kind]) return 0;
    const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
    if (!subs.length) return 0;
    const keys = await vapidKeys(db);
    const payload = JSON.stringify(n);
    let sent = 0;
    await Promise.all(subs.map(async (s) => {
      try {
        await sender({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, keys);
        sent++;
      } catch (e) {
        // 404/410: el móvil ya no acepta avisos (los desactivó o desinstaló): se borra
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
        else console.error('aviso push', code ?? e);
      }
    }));
    return sent;
  } catch (e) {
    console.error('aviso push', e);
    return 0;
  }
}
