import { and, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { friendships, routineDays, routineItems, routines, sets, users, workouts } from '@/db/schema';
import { HttpError } from './data';
import { computeStreak } from './streak';

export const ONLINE_MS = 5 * 60_000;

export function isOnline(lastActiveAt: Date | null, now = new Date()) {
  return lastActiveAt != null && now.getTime() - lastActiveAt.getTime() < ONLINE_MS;
}

/** «Conectado», «hace 12 min», «hace 3 h», «ayer», «hace 5 días». */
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

// ---------- Amigos ----------

const pair = (a: string, b: string) => or(
  and(eq(friendships.requesterId, a), eq(friendships.addresseeId, b)),
  and(eq(friendships.requesterId, b), eq(friendships.addresseeId, a)),
);

export async function relation(db: DB, me: string, other: string) {
  const [f] = await db.select().from(friendships).where(pair(me, other)).limit(1);
  if (!f) return { state: 'none' as const, id: null };
  if (f.status === 'accepted') return { state: 'friends' as const, id: f.id };
  return { state: f.requesterId === me ? ('sent' as const) : ('received' as const), id: f.id };
}

export async function areFriends(db: DB, a: string, b: string) {
  return (await relation(db, a, b)).state === 'friends';
}

async function assertRealUser(db: DB, id: string) {
  const [u] = await db.select({ id: users.id, isDemo: users.isDemo }).from(users).where(eq(users.id, id)).limit(1);
  if (!u || u.isDemo) throw new HttpError(404, 'Ese usuario no existe');
}

/** Busca por nombre (nunca por correo, para no exponerlo). No salen cuentas demo ni tú. */
export async function searchUsers(db: DB, me: string, q: string) {
  const term = q.trim().replace(/[%_\\]/g, '');
  if (term.length < 2) return [];
  const rows = await db.select({ id: users.id, name: users.name, lastActiveAt: users.lastActiveAt }).from(users)
    .where(and(ilike(users.name, `%${term}%`), eq(users.isDemo, false), ne(users.id, me)))
    .orderBy(users.name).limit(20);
  const rels = rows.length ? await db.select().from(friendships)
    .where(or(and(eq(friendships.requesterId, me), inArray(friendships.addresseeId, rows.map((r) => r.id))),
      and(eq(friendships.addresseeId, me), inArray(friendships.requesterId, rows.map((r) => r.id))))) : [];
  return rows.map((r) => {
    const f = rels.find((x) => x.requesterId === r.id || x.addresseeId === r.id);
    const state = !f ? 'none' : f.status === 'accepted' ? 'friends' : f.requesterId === me ? 'sent' : 'received';
    return { id: r.id, name: r.name, state, online: state === 'friends' && isOnline(r.lastActiveAt) };
  });
}

/** Envía solicitud. Si el otro ya te la había mandado, quedáis como amigos. */
export async function sendRequest(db: DB, me: string, other: string) {
  if (me === other) throw new HttpError(400, 'No puedes agregarte a ti');
  await assertRealUser(db, other);
  const rel = await relation(db, me, other);
  if (rel.state === 'friends') throw new HttpError(409, 'Ya sois amigos');
  if (rel.state === 'sent') throw new HttpError(409, 'Ya le has enviado una solicitud');
  if (rel.state === 'received') {
    await db.update(friendships).set({ status: 'accepted' }).where(eq(friendships.id, rel.id!));
    return 'friends';
  }
  await db.insert(friendships).values({ requesterId: me, addresseeId: other }).onConflictDoNothing();
  return 'sent';
}

export async function respondRequest(db: DB, me: string, other: string, accept: boolean) {
  const rel = await relation(db, me, other);
  if (rel.state !== 'received') throw new HttpError(404, 'No tienes ninguna solicitud de esa persona');
  if (accept) await db.update(friendships).set({ status: 'accepted' }).where(eq(friendships.id, rel.id!));
  else await db.delete(friendships).where(eq(friendships.id, rel.id!));
}

/** Quita la amistad o cancela la solicitud enviada. */
export async function removeFriend(db: DB, me: string, other: string) {
  const rel = await relation(db, me, other);
  if (rel.state === 'none') throw new HttpError(404, 'No tienes relación con esa persona');
  await db.delete(friendships).where(eq(friendships.id, rel.id!));
}

export async function pendingCount(db: DB, me: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(friendships)
    .where(and(eq(friendships.addresseeId, me), eq(friendships.status, 'pending')));
  return Number(r.n);
}

export async function friendsOverview(db: DB, me: string, today: string, now = new Date()) {
  const rows = await db.select().from(friendships).where(or(eq(friendships.requesterId, me), eq(friendships.addresseeId, me)))
    .orderBy(desc(friendships.createdAt));
  const ids = [...new Set(rows.map((r) => (r.requesterId === me ? r.addresseeId : r.requesterId)))];
  const people = ids.length ? await db.select({ id: users.id, name: users.name, lastActiveAt: users.lastActiveAt }).from(users).where(inArray(users.id, ids)) : [];
  const byId = new Map(people.map((p) => [p.id, p]));
  const friendIds = rows.filter((r) => r.status === 'accepted').map((r) => (r.requesterId === me ? r.addresseeId : r.requesterId));
  const streaks = await userStreaks(db, friendIds, today);
  const last = friendIds.length ? await db.select({ userId: workouts.userId, date: sql<string>`max(${workouts.date})`, n: sql<number>`count(*)::int` })
    .from(workouts).where(inArray(workouts.userId, friendIds)).groupBy(workouts.userId) : [];
  const lastMap = new Map(last.map((l) => [l.userId, l]));

  const friends = friendIds.map((id) => {
    const p = byId.get(id)!;
    return {
      id, name: p.name, online: isOnline(p.lastActiveAt, now), lastSeen: lastSeenText(p.lastActiveAt, now),
      streak: streaks.get(id)!, lastWorkout: lastMap.get(id)?.date ?? null, workouts: Number(lastMap.get(id)?.n ?? 0),
    };
  }).sort((a, b) => Number(b.online) - Number(a.online) || b.streak.current - a.streak.current || a.name.localeCompare(b.name, 'es'));

  const pend = (kind: 'received' | 'sent') => rows
    .filter((r) => r.status === 'pending' && (kind === 'received' ? r.addresseeId === me : r.requesterId === me))
    .map((r) => { const id = kind === 'received' ? r.requesterId : r.addresseeId; return { id, name: byId.get(id)?.name ?? '?' }; });

  return { friends, received: pend('received'), sent: pend('sent') };
}

export async function publicProfile(db: DB, id: string) {
  const [u] = await db.select({ id: users.id, name: users.name, lastActiveAt: users.lastActiveAt, createdAt: users.createdAt, isDemo: users.isDemo })
    .from(users).where(eq(users.id, id)).limit(1);
  return u ?? null;
}
