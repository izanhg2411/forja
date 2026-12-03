import 'server-only';
import { del } from '@vercel/blob';
import type { DB } from '@/db';
import { userMediaUrls } from './posts';

/** Borra de Vercel Blob las fotos y vídeos de un usuario (si Blob está activado). No falla si no puede. */
export async function deleteUserMedia(db: DB, userId: string) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  const urls = await userMediaUrls(db, userId);
  if (urls.length) await del(urls).catch((e) => console.error('No se pudieron borrar los archivos', e));
}
