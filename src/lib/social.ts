import { and, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { blocks, follows, routineDays, routineItems, routines, sets, users, workouts } from '@/db/schema';
import { HttpError } from './data';
import { computeStreak } from './streak';

export const ONLINE_MS = 5 * 60_000;

export function isOnline(lastActiveAt: Date | null, now = new Date()) {
  return lastActiveAt != null && now.getTime() - lastActiveAt.getTime() < ONLINE_MS;
}

/** «Conectado ahora», «Hace 12 min», «Hace 3 h», «Ayer», «Hace 5 días». */
export function lastSeenText(lastActiveAt: Date | null, now = new Date()) {
  if (!lastActiveAt) return 'Sin actividad';
  const min = Math.floor((now.getTime() - lastActiveAt.getTime()) / 60_000);
  if (min < 5) return 'Conectado ahora';
  if (min < 60) return `Hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Hace ${h} h`;
  const days = Math.floor(h / 24);
  return days === 1 ? 'Ayer' : `Hace ${days} días`;
}

/** Guarda que el usuario está usando la app (como mucho una escritura por minuto). */
export async function touchActivity(db: DB, userId: string, last: Date | null, now = new Date()) {
  if (last && now.getTime() - last.getTime() < 60_000) return;
  await db.update(users).set({ lastActiveAt: now }).where(eq(users.id, userId));
}

// ---------- Racha ----------

export async function userStreaks(db: DB, userIds: string[], today: string) {
  if (!userIds.length) return new Map<string, ReturnType<typeof computeStreak>>();
  const plan = await db.select({ userId: routines.userId, weekday: routineDays.weekday })
    .from(routines).innerJoin(routineDays, eq(routineDays.routineId, routines.id))
    .innerJoin(routineItems, eq(routineItems.dayId, routineDays.id))
    .where(inArray(routines.userId, userIds)).groupBy(routines.userId, routineDays.weekday);
  // un día cuenta como entrenado si tiene al menos una serie
  const done = await db.selectDistinct({ userId: workouts.userId, date: workouts.date })
    .from(workouts).innerJoin(sets, eq(sets.workoutId, workouts.id)).where(inArray(workouts.userId, userIds));
  const out = new Map<string, ReturnType<typeof computeStreak>>();
  for (const id of userIds) {
    out.set(id, computeStreak(
      new Set(plan.filter((p) => p.userId === id).map((p) => p.weekday)),
      done.filter((d) => d.userId === id).map((d) => d.date),
      today,
    ));
  }
  return out;
}

export async function userStreak(db: DB, userId: string, today: string) {
  return (await userStreaks(db, [userId], today)).get(userId)!;
}

/** Días con al menos una serie, para el calendario del perfil. */
export async function trainedDays(db: DB, userId: string, since: string) {
  const rows = await db.selectDistinct({ date: workouts.date }).from(workouts).innerJoin(sets, eq(sets.workoutId, workouts.id))
    .where(and(eq(workouts.userId, userId), sql`${workouts.date} >= ${since}`));
  return rows.map((r) => r.date);
}

// ---------- Seguir ----------

export type FollowState = 'none' | 'pending' | 'following';

async function edge(db: DB, follower: string, following: string) {
  const [f] = await db.select().from(follows).where(and(eq(follows.followerId, follower), eq(follows.followingId, following))).limit(1);
  return f ?? null;
}

export async function followState(db: DB, me: string, other: string): Promise<FollowState> {
  const f = await edge(db, me, other);
  return !f ? 'none' : f.status === 'accepted' ? 'following' : 'pending';
}

/** ¿Puede «viewer» ver el contenido del perfil de «owner»? */
export async function canView(db: DB, viewer: { id: string; isAdmin: boolean }, owner: { id: string; isPrivate: boolean }) {
  if (viewer.id === owner.id || viewer.isAdmin || !owner.isPrivate) return true;
  return (await followState(db, viewer.id, owner.id)) === 'following';
}

async function realUser(db: DB, id: string) {
  const [u] = await db.select({ id: users.id, isDemo: users.isDemo, isPrivate: users.isPrivate }).from(users).where(eq(users.id, id)).limit(1);
  if (!u || u.isDemo) throw new HttpError(404, 'Ese usuario no existe');
  return u;
}

/** Seguir: si la cuenta es privada queda como solicitud hasta que la acepte. */
export async function follow(db: DB, me: string, other: string): Promise<FollowState> {
  if (me === other) throw new HttpError(400, 'No puedes seguirte a ti');
  const u = await realUser(db, other);
  const [b] = await db.select({ x: blocks.blockerId }).from(blocks)
    .where(sql`(${blocks.blockerId} = ${me} and ${blocks.blockedId} = ${other}) or (${blocks.blockerId} = ${other} and ${blocks.blockedId} = ${me})`).limit(1);
  if (b) throw new HttpError(403, 'No puedes seguir a esta persona');
  if (await edge(db, me, other)) throw new HttpError(409, 'Ya le sigues o tienes una solicitud enviada');
  const status = u.isPrivate ? 'pending' : 'accepted';
  await db.insert(follows).values({ followerId: me, followingId: other, status }).onConflictDoNothing();
  return status === 'accepted' ? 'following' : 'pending';
}

/** Dejar de seguir (o cancelar la solicitud). */
export async function unfollow(db: DB, me: string, other: string) {
  const f = await edge(db, me, other);
  if (!f) throw new HttpError(404, 'No sigues a esa persona');
  await db.delete(follows).where(eq(follows.id, f.id));
}

export async function respondFollower(db: DB, me: string, follower: string, accept: boolean) {
  const f = await edge(db, follower, me);
  if (!f || f.status !== 'pending') throw new HttpError(404, 'No tienes ninguna solicitud de esa persona');
  if (accept) await db.update(follows).set({ status: 'accepted' }).where(eq(follows.id, f.id));
  else await db.delete(follows).where(eq(follows.id, f.id));
}

/** Quitar a alguien de tus seguidores. */
export async function removeFollower(db: DB, me: string, follower: string) {
  const f = await edge(db, follower, me);
  if (!f) throw new HttpError(404, 'Esa persona no te sigue');
  await db.delete(follows).where(eq(follows.id, f.id));
}

/** Al hacer pública la cuenta, las solicitudes pendientes se aceptan. */
export async function acceptAllPending(db: DB, me: string) {
  await db.update(follows).set({ status: 'accepted' }).where(and(eq(follows.followingId, me), eq(follows.status, 'pending')));
}

export async function followCounts(db: DB, userId: string) {
  const [r] = await db.select({
    followers: sql<number>`count(*) filter (where ${follows.followingId} = ${userId} and ${follows.status} = 'accepted')::int`,
    following: sql<number>`count(*) filter (where ${follows.followerId} = ${userId} and ${follows.status} = 'accepted')::int`,
  }).from(follows).where(sql`${follows.followerId} = ${userId} or ${follows.followingId} = ${userId}`);
  return { followers: Number(r?.followers ?? 0), following: Number(r?.following ?? 0) };
}

export async function pendingCount(db: DB, me: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(follows)
    .where(and(eq(follows.followingId, me), eq(follows.status, 'pending')));
  return Number(r.n);
}

type Person = { id: string; name: string; username: string | null; isPrivate: boolean; lastActiveAt: Date | null };

async function people(db: DB, ids: string[]): Promise<Map<string, Person>> {
  if (!ids.length) return new Map();
  const rows = await db.select({ id: users.id, name: users.name, username: users.username, isPrivate: users.isPrivate, lastActiveAt: users.lastActiveAt }).from(users).where(inArray(users.id, ids));
  return new Map(rows.map((r) => [r.id, r]));
}

/** Seguidores o seguidos (aceptados) de un usuario, con si tú les sigues. */
export async function followList(db: DB, userId: string, kind: 'followers' | 'following', me: string) {
  const rows = await db.select().from(follows)
    .where(and(eq(kind === 'followers' ? follows.followingId : follows.followerId, userId), eq(follows.status, 'accepted')))
    .orderBy(desc(follows.createdAt));
  const ids = rows.map((r) => (kind === 'followers' ? r.followerId : r.followingId));
  const ppl = await people(db, ids);
  const mine = ids.length ? await db.select().from(follows).where(and(eq(follows.followerId, me), inArray(follows.followingId, ids))) : [];
  return ids.map((id) => {
    const m = mine.find((f) => f.followingId === id);
    return { id, name: ppl.get(id)?.name ?? '?', username: ppl.get(id)?.username ?? null, state: (m ? (m.status === 'accepted' ? 'following' : 'pending') : 'none') as FollowState };
  });
}

/** Busca por nombre o @usuario (nunca por correo). No salen cuentas demo ni tú. */
export async function searchUsers(db: DB, me: string, q: string) {
  const term = q.trim().replace(/^@/, '').replace(/[%_\\]/g, '');
  if (term.length < 2) return [];
  const rows = await db.select({ id: users.id, name: users.name, username: users.username, isPrivate: users.isPrivate }).from(users)
    .where(and(or(ilike(users.name, `%${term}%`), ilike(users.username, `%${term}%`)), eq(users.isDemo, false), ne(users.id, me)))
    .orderBy(users.name).limit(20);
  const mine = rows.length ? await db.select().from(follows).where(and(eq(follows.followerId, me), inArray(follows.followingId, rows.map((r) => r.id)))) : [];
  return rows.map((r) => {
    const m = mine.find((f) => f.followingId === r.id);
    return { id: r.id, name: r.name, username: r.username, isPrivate: r.isPrivate, state: (m ? (m.status === 'accepted' ? 'following' : 'pending') : 'none') as FollowState };
  });
}

/** Pestaña Social: a quién sigues (con racha y conexión) y solicitudes recibidas. */
export async function socialOverview(db: DB, me: string, today: string, now = new Date()) {
  const out = await db.select().from(follows).where(eq(follows.followerId, me));
  const inc = await db.select().from(follows).where(and(eq(follows.followingId, me), eq(follows.status, 'pending'))).orderBy(desc(follows.createdAt));
  const followingIds = out.filter((f) => f.status === 'accepted').map((f) => f.followingId);
  const pendingIds = out.filter((f) => f.status === 'pending').map((f) => f.followingId);
  const ppl = await people(db, [...followingIds, ...pendingIds, ...inc.map((f) => f.followerId)]);
  const streaks = await userStreaks(db, followingIds, today);
  const last = followingIds.length ? await db.select({ userId: workouts.userId, date: sql<string>`max(${workouts.date})` })
    .from(workouts).where(inArray(workouts.userId, followingIds)).groupBy(workouts.userId) : [];
  const lastMap = new Map(last.map((l) => [l.userId, l.date]));
  const following = followingIds.map((id) => {
    const p = ppl.get(id)!;
    return { id, name: p.name, username: p.username, online: isOnline(p.lastActiveAt, now), lastSeen: lastSeenText(p.lastActiveAt, now), streak: streaks.get(id)!, lastWorkout: lastMap.get(id) ?? null };
  }).sort((a, b) => Number(b.online) - Number(a.online) || b.streak.current - a.streak.current || a.name.localeCompare(b.name, 'es'));
  return {
    following,
    requests: inc.map((f) => ({ id: f.followerId, name: ppl.get(f.followerId)?.name ?? '?', username: ppl.get(f.followerId)?.username ?? null })),
    sent: pendingIds.map((id) => ({ id, name: ppl.get(id)?.name ?? '?', username: ppl.get(id)?.username ?? null })),
  };
}

export async function publicProfile(db: DB, id: string) {
  const [u] = await db.select({
    id: users.id, name: users.name, username: users.username, lastActiveAt: users.lastActiveAt, createdAt: users.createdAt, isDemo: users.isDemo,
    isPrivate: users.isPrivate, showBodyStats: users.showBodyStats, gender: users.gender, birthDate: users.birthDate, heightCm: users.heightCm, gym: users.gym, avatar: users.avatar, instagram: users.instagram, tiktok: users.tiktok,
  }).from(users).where(eq(users.id, id)).limit(1);
  return u ?? null;
}
