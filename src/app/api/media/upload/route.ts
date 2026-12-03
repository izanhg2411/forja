import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { tooManyAttempts } from '@/lib/rate-limit';
import { viewerOf } from '@/lib/viewer';

/**
 * Da permiso al navegador para subir una foto o un vídeo directamente a Vercel Blob
 * (el archivo no pasa por nuestro servidor). Solo usuarios con sesión, solo imágenes y vídeos.
 */
export const POST = withUser(async ({ db, userId, req }) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new HttpError(503, 'La subida de vídeos aún no está activada');
  const me = await viewerOf(db, userId);
  if (me.isDemo) throw new HttpError(403, 'Las cuentas de demostración no pueden publicar');
  if (tooManyAttempts(`upload:${userId}`, 30, 60 * 60 * 1000)) throw new HttpError(429, 'Demasiadas subidas seguidas. Espera un rato.');
  const body = (await req.json()) as HandleUploadBody;
  return handleUpload({
    body, request: req,
    onBeforeGenerateToken: async (pathname) => {
      if (!pathname.startsWith(`posts/${userId}/`)) throw new HttpError(400, 'Ruta no válida');
      return { allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'], maximumSizeInBytes: 60 * 1024 * 1024, addRandomSuffix: true };
    },
  });
});
