import { and, desc, eq, inArray, lt, or, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { blocks, exercises, follows, postComments, postLikes, postRatings, posts, reports, users, type PostKind } from '@/db/schema';
import { HttpError } from './data';

export const KIND_INFO: Record<PostKind, { label: string; emoji: string; hint: string }> = {
  entreno: { label: 'Entreno hecho', emoji: '💪', hint: 'Enseña el entreno que acabas de terminar' },
  progreso: { label: 'Progreso', emoji: '📸', hint: '«Ya se me nota la espalda», antes y después…' },
  puntuame: { label: 'Puntúame', emoji: '⭐', hint: 'Los demás te ponen nota del 1 al 10' },
  tecnica: { label: 'Técnica', emoji: '🎥', hint: 'Enseña cómo haces un ejercicio o un agarre' },
  corrigeme: { label: 'Corrígeme', emoji: '🛠️', hint: 'Pide que te corrijan la técnica; marca la mejor corrección' },
};

export const MIN_AGE = 16;
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

export function ageOf(birthDate: string | null, today: string) {
  if (!birthDate) return null;
  const [y, m, d] = birthDate.split('-').map(Number), [ty, tm, td] = today.split('-').map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

/** ¿Hay bloqueo entre los dos (en cualquier sentido)? */
async function blockedBetween(db: DB, a: string, b: string) {
  const [r] = await db.select({ x: blocks.blockerId }).from(blocks)
    .where(or(and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)), and(eq(blocks.blockerId, b), eq(blocks.blockedId, a)))).limit(1);
  return !!r;
}

/** Condición SQL: quien mira puede ver las publicaciones de ese autor (público, le sigue aceptado, es él o es admin) y no hay bloqueo. */
function visibleTo(viewer: { id: string; isAdmin: boolean }) {
  const notBlocked = sql`not exists (select 1 from ${blocks} where (${blocks.blockerId} = ${viewer.id} and ${blocks.blockedId} = ${posts.userId}) or (${blocks.blockerId} = ${posts.userId} and ${blocks.blockedId} = ${viewer.id}))`;
  if (viewer.isAdmin) return notBlocked;
  return and(notBlocked, or(eq(posts.userId, viewer.id), eq(users.isPrivate, false),
    sql`exists (select 1 from ${follows} where ${follows.followerId} = ${viewer.id} and ${follows.followingId} = ${posts.userId} and ${follows.status} = 'accepted')`));
}

const cols = (viewerId: string) => ({
  id: posts.id, userId: posts.userId, name: users.name, kind: posts.kind, caption: posts.caption, mediaType: posts.mediaType, mediaUrl: posts.mediaUrl,
  exercise: exercises.name, bestCommentId: posts.bestCommentId, createdAt: posts.createdAt,
  likes: sql<number>`(select count(*)::int from ${postLikes} where ${postLikes.postId} = ${posts.id})`,
  liked: sql<boolean>`exists (select 1 from ${postLikes} where ${postLikes.postId} = ${posts.id} and ${postLikes.userId} = ${viewerId})`,
  comments: sql<number>`(select count(*)::int from ${postComments} where ${postComments.postId} = ${posts.id})`,
  rating: sql<number | null>`(select round(avg(${postRatings.score})::numeric, 1)::float from ${postRatings} where ${postRatings.postId} = ${posts.id})`,
  votes: sql<number>`(select count(*)::int from ${postRatings} where ${postRatings.postId} = ${posts.id})`,
  myScore: sql<number | null>`(select ${postRatings.score} from ${postRatings} where ${postRatings.postId} = ${posts.id} and ${postRatings.userId} = ${viewerId})`,
});
export type PostView = Awaited<ReturnType<typeof listPosts>>[number];

/**
 * Publicaciones que puede ver `viewer`.
 *  - siguiendo: las tuyas y las de quien sigues
 *  - descubrir: cuentas públicas (sin las tuyas)
 *  - user: las de un perfil
 */
export async function listPosts(db: DB, viewer: { id: string; isAdmin: boolean }, opts: { feed?: 'siguiendo' | 'descubrir'; userId?: string; kind?: PostKind | null; before?: number | null; limit?: number }) {
  const where = [visibleTo(viewer), eq(users.isDemo, false)];
  if (opts.feed === 'siguiendo') where.push(or(eq(posts.userId, viewer.id), sql`exists (select 1 from ${follows} where ${follows.followerId} = ${viewer.id} and ${follows.followingId} = ${posts.userId} and ${follows.status} = 'accepted')`)!);
  if (opts.feed === 'descubrir') where.push(eq(users.isPrivate, false), sql`${posts.userId} <> ${viewer.id}`);
  if (opts.userId) where.push(eq(posts.userId, opts.userId));
  if (opts.kind) where.push(eq(posts.kind, opts.kind));
  if (opts.before) where.push(lt(posts.id, opts.before));
  const rows = await db.select(cols(viewer.id)).from(posts).innerJoin(users, eq(users.id, posts.userId)).leftJoin(exercises, eq(exercises.id, posts.exerciseId))
    .where(and(...where)).orderBy(desc(posts.id)).limit(opts.limit ?? 30);
  return rows.map((r) => ({ ...r, likes: Number(r.likes), comments: Number(r.comments), votes: Number(r.votes), rating: r.rating == null ? null : Number(r.rating), createdAt: r.createdAt.toISOString() }));
}

/** Una publicación si la puedes ver; si no, 404 (no se dice si existe). */
export async function getPost(db: DB, viewer: { id: string; isAdmin: boolean }, id: number) {
  const rows = await db.select(cols(viewer.id)).from(posts).innerJoin(users, eq(users.id, posts.userId)).leftJoin(exercises, eq(exercises.id, posts.exerciseId))
    .where(and(eq(posts.id, id), visibleTo(viewer))).limit(1);
  const r = rows[0];
  if (!r) throw new HttpError(404, 'Esa publicación no existe o no la puedes ver');
  return { ...r, likes: Number(r.likes), comments: Number(r.comments), votes: Number(r.votes), rating: r.rating == null ? null : Number(r.rating), createdAt: r.createdAt.toISOString() };
}

export async function listComments(db: DB, viewerId: string, postId: number) {
  const rows = await db.select({ id: postComments.id, userId: postComments.userId, name: users.name, parentId: postComments.parentId, body: postComments.body, createdAt: postComments.createdAt })
    .from(postComments).innerJoin(users, eq(users.id, postComments.userId))
    .where(and(eq(postComments.postId, postId),
      sql`not exists (select 1 from ${blocks} where (${blocks.blockerId} = ${viewerId} and ${blocks.blockedId} = ${postComments.userId}) or (${blocks.blockerId} = ${postComments.userId} and ${blocks.blockedId} = ${viewerId}))`))
    .orderBy(postComments.id);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

export function validMedia(type: 'image' | 'video' | null, url: string | null) {
  if (!type || !url) return !type && !url;
  if (BLOB_HOST.test(url)) return true;
  // sin Vercel Blob (local / tests): la foto va en la base de datos, comprimida
  return type === 'image' && /^data:image\/(jpeg|png|webp);base64,/.test(url) && url.length < 1_500_000;
}

export async function createPost(db: DB, user: { id: string; birthDate: string | null; isDemo: boolean }, today: string,
  input: { kind: PostKind; caption: string; mediaType: 'image' | 'video' | null; mediaUrl: string | null; exerciseId?: number | null; ageOk?: boolean }) {
  if (user.isDemo) throw new HttpError(403, 'Las cuentas de demostración no pueden publicar. Crea una cuenta para hacerlo.');
  const age = ageOf(user.birthDate, today);
  if (age != null ? age < MIN_AGE : !input.ageOk) throw new HttpError(403, `Para publicar tienes que tener ${MIN_AGE} años o más`);
  if (!input.mediaUrl && !input.caption.trim()) throw new HttpError(400, 'Añade una foto, un vídeo o un texto');
  if (!validMedia(input.mediaType, input.mediaUrl)) throw new HttpError(400, 'Archivo no válido');
  if (input.kind === 'puntuame' && !input.mediaUrl) throw new HttpError(400, 'Para que te puntúen, sube una foto o un vídeo');
  const [p] = await db.insert(posts).values({ userId: user.id, kind: input.kind, caption: input.caption.trim(), mediaType: input.mediaType, mediaUrl: input.mediaUrl, exerciseId: input.exerciseId ?? null }).returning({ id: posts.id });
  return p;
}

async function ownPost(db: DB, userId: string, id: number, isAdmin = false) {
  const [p] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!p || (p.userId !== userId && !isAdmin)) throw new HttpError(404, 'Esa publicación no existe');
  return p;
}

/** Borra la publicación (el autor o un admin) y devuelve la URL del archivo para borrarlo de Blob. */
export async function deletePost(db: DB, user: { id: string; isAdmin: boolean }, id: number) {
  const p = await ownPost(db, user.id, id, user.isAdmin);
  await db.delete(posts).where(eq(posts.id, id));
  return p.mediaUrl && BLOB_HOST.test(p.mediaUrl) ? p.mediaUrl : null;
}

export async function toggleLike(db: DB, viewer: { id: string; isAdmin: boolean }, id: number) {
  await getPost(db, viewer, id);
  const del = await db.delete(postLikes).where(and(eq(postLikes.postId, id), eq(postLikes.userId, viewer.id))).returning();
  if (!del.length) await db.insert(postLikes).values({ postId: id, userId: viewer.id }).onConflictDoNothing();
  return !del.length;
}

export async function addComment(db: DB, viewer: { id: string; isAdmin: boolean; isDemo: boolean }, id: number, body: string, parentId: number | null) {
  if (viewer.isDemo) throw new HttpError(403, 'Las cuentas de demostración no pueden comentar');
  const p = await getPost(db, viewer, id);
  if (await blockedBetween(db, viewer.id, p.userId)) throw new HttpError(403, 'No puedes comentar aquí');
  const text = body.trim();
  if (!text) throw new HttpError(400, 'Escribe algo');
  if (parentId) {
    const [c] = await db.select({ postId: postComments.postId }).from(postComments).where(eq(postComments.id, parentId)).limit(1);
    if (!c || c.postId !== id) throw new HttpError(400, 'Ese comentario no existe');
  }
  const [c] = await db.insert(postComments).values({ postId: id, userId: viewer.id, body: text, parentId }).returning({ id: postComments.id });
  return c;
}

/** Borrar un comentario: quien lo escribió, el autor de la publicación o un admin. */
export async function deleteComment(db: DB, viewer: { id: string; isAdmin: boolean }, commentId: number) {
  const [c] = await db.select({ userId: postComments.userId, owner: posts.userId, postId: posts.id }).from(postComments)
    .innerJoin(posts, eq(posts.id, postComments.postId)).where(eq(postComments.id, commentId)).limit(1);
  if (!c || (c.userId !== viewer.id && c.owner !== viewer.id && !viewer.isAdmin)) throw new HttpError(404, 'Ese comentario no existe');
  await db.delete(postComments).where(or(eq(postComments.id, commentId), eq(postComments.parentId, commentId)));
  await db.update(posts).set({ bestCommentId: null }).where(and(eq(posts.id, c.postId), eq(posts.bestCommentId, commentId)));
}

export async function ratePost(db: DB, viewer: { id: string; isAdmin: boolean; isDemo: boolean }, id: number, score: number) {
  if (viewer.isDemo) throw new HttpError(403, 'Las cuentas de demostración no pueden puntuar');
  const p = await getPost(db, viewer, id);
  if (p.kind !== 'puntuame') throw new HttpError(400, 'Esta publicación no pide nota');
  if (p.userId === viewer.id) throw new HttpError(400, 'No puedes puntuarte a ti');
  await db.insert(postRatings).values({ postId: id, userId: viewer.id, score })
    .onConflictDoUpdate({ target: [postRatings.postId, postRatings.userId], set: { score } });
}

/** El autor de un «Corrígeme» marca (o quita) la mejor corrección. */
export async function setBest(db: DB, userId: string, id: number, commentId: number | null) {
  const p = await ownPost(db, userId, id);
  if (p.kind !== 'corrigeme') throw new HttpError(400, 'Solo en las publicaciones «Corrígeme»');
  if (commentId) {
    const [c] = await db.select({ postId: postComments.postId }).from(postComments).where(eq(postComments.id, commentId)).limit(1);
    if (!c || c.postId !== id) throw new HttpError(400, 'Ese comentario no existe');
  }
  await db.update(posts).set({ bestCommentId: commentId }).where(eq(posts.id, id));
}

export async function report(db: DB, viewer: { id: string; isAdmin: boolean }, input: { postId?: number | null; commentId?: number | null; reason: string }) {
  if (input.postId) await getPost(db, viewer, input.postId);
  else if (input.commentId) {
    const [c] = await db.select({ postId: postComments.postId }).from(postComments).where(eq(postComments.id, input.commentId)).limit(1);
    if (!c) throw new HttpError(404, 'Ese comentario no existe');
    await getPost(db, viewer, c.postId);
  } else throw new HttpError(400, 'Falta qué reportar');
  await db.insert(reports).values({ reporterId: viewer.id, postId: input.postId ?? null, commentId: input.commentId ?? null, reason: input.reason.trim().slice(0, 300) || 'Sin motivo' });
}

export async function setBlock(db: DB, me: string, other: string, on: boolean) {
  if (me === other) throw new HttpError(400, 'No puedes bloquearte a ti');
  if (on) {
    await db.insert(blocks).values({ blockerId: me, blockedId: other }).onConflictDoNothing();
    // al bloquear se deja de seguir en los dos sentidos
    await db.delete(follows).where(or(and(eq(follows.followerId, me), eq(follows.followingId, other)), and(eq(follows.followerId, other), eq(follows.followingId, me))));
  } else await db.delete(blocks).where(and(eq(blocks.blockerId, me), eq(blocks.blockedId, other)));
}

export async function isBlockedByMe(db: DB, me: string, other: string) {
  const [r] = await db.select({ x: blocks.blockerId }).from(blocks).where(and(eq(blocks.blockerId, me), eq(blocks.blockedId, other))).limit(1);
  return !!r;
}

/** Para el panel de admin: reportes con su publicación. */
export async function listReports(db: DB) {
  const rows = await db.select({ id: reports.id, reason: reports.reason, createdAt: reports.createdAt, postId: reports.postId, commentId: reports.commentId, reporter: users.name, comment: postComments.body, commentPostId: postComments.postId })
    .from(reports).innerJoin(users, eq(users.id, reports.reporterId)).leftJoin(postComments, eq(postComments.id, reports.commentId))
    .orderBy(desc(reports.id)).limit(100);
  return rows;
}

export async function dismissReports(db: DB, ids: number[]) {
  if (ids.length) await db.delete(reports).where(inArray(reports.id, ids));
}

/** URLs de los archivos (en Blob) de las publicaciones de un usuario, para borrarlos al borrar su cuenta. */
export async function userMediaUrls(db: DB, userId: string) {
  const rows = await db.select({ url: posts.mediaUrl }).from(posts).where(eq(posts.userId, userId));
  return rows.map((r) => r.url).filter((u): u is string => !!u && BLOB_HOST.test(u));
}
