import { del } from '@vercel/blob';
import { idParam, withUser } from '@/lib/api';
import { deletePost } from '@/lib/posts';
import { viewerOf } from '@/lib/viewer';

export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => {
  const url = await deletePost(db, await viewerOf(db, userId), idParam(params.id));
  if (url && process.env.BLOB_READ_WRITE_TOKEN) await del(url).catch((e) => console.error('No se pudo borrar el archivo', e));
});
