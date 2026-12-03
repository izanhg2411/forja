import { asc, eq, inArray, isNull } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, routineDays, routineItems, routines, users } from '@/db/schema';
import { HttpError } from './data';
import { applyTemplate, clearDay, copyRoutineTo, ensureRoutine, getRoutine, type PlanDay } from './routine';
import { LIBRARY, librarySlug } from './routine-library';

/** Huella de una rutina: qué ejercicios van cada día y en qué orden (sin series ni títulos). Dos rutinas iguales tienen la misma. */
export function fingerprint(days: { weekday: number; exerciseIds: number[] }[]) {
  return days.filter((d) => d.exerciseIds.length).sort((a, b) => a.weekday - b.weekday).map((d) => `${d.weekday}:${d.exerciseIds.join(',')}`).join('|');
}

async function baseIds(db: DB) {
  const rows = await db.select({ id: exercises.id, name: exercises.name }).from(exercises).where(isNull(exercises.userId));
  return new Map(rows.map((r) => [r.name, r.id]));
}

/** Todas las rutinas de usuarios reales, agrupadas por huella. */
async function routinesByFingerprint(db: DB) {
  const rows = await db.select({ userId: routines.userId, weekday: routineDays.weekday, exerciseId: routineItems.exerciseId, position: routineItems.position, itemId: routineItems.id })
    .from(routineItems).innerJoin(routineDays, eq(routineDays.id, routineItems.dayId)).innerJoin(routines, eq(routines.id, routineDays.routineId))
    .innerJoin(users, eq(users.id, routines.userId)).where(eq(users.isDemo, false))
    .orderBy(asc(routineItems.position), asc(routineItems.id));
  const perUser = new Map<string, Map<number, number[]>>();
  for (const r of rows) {
    const days = perUser.get(r.userId) ?? new Map<number, number[]>();
    days.set(r.weekday, [...(days.get(r.weekday) ?? []), r.exerciseId]);
    perUser.set(r.userId, days);
  }
  const groups = new Map<string, string[]>();
  for (const [userId, days] of perUser) {
    const fp = fingerprint([...days.entries()].map(([weekday, exerciseIds]) => ({ weekday, exerciseIds })));
    groups.set(fp, [...(groups.get(fp) ?? []), userId]);
  }
  return { groups, fpOf: new Map([...groups.entries()].flatMap(([fp, ids]) => ids.map((id) => [id, fp] as const))) };
}

export type CommunityRoutine = { ownerId: string; ownerName: string; name: string; users: number; creator: boolean; mine: boolean; days: PlanDay[] };

/**
 * Catálogo para elegir rutina:
 *  - library: las predeterminadas con cuánta gente las usa
 *  - community: la del creador de la app y las rutinas que usan 2 o más personas (de cuentas públicas)
 */
export async function routineCatalog(db: DB, viewerId: string) {
  const [{ groups, fpOf }, ids] = await Promise.all([routinesByFingerprint(db), baseIds(db)]);
  const libFp = new Map(LIBRARY.map((r) => [fingerprint(r.days.map((d) => ({ weekday: d.weekday, exerciseIds: d.exercises.map((x) => ids.get(typeof x === 'string' ? x : x.name) ?? -1) }))), r.slug]));
  const myFp = fpOf.get(viewerId) ?? null;
  const library = LIBRARY.map((r) => {
    const fp = [...libFp.entries()].find(([, s]) => s === r.slug)![0];
    return { ...r, users: groups.get(fp)?.length ?? 0, mine: myFp === fp };
  });

  const people = await db.select({ id: users.id, name: users.name, isPrivate: users.isPrivate, isAdmin: users.isAdmin, createdAt: users.createdAt }).from(users)
    .where(inArray(users.id, [...fpOf.keys(), viewerId]));
  const byId = new Map(people.map((p) => [p.id, p]));
  const community: CommunityRoutine[] = [];
  for (const [fp, members] of groups) {
    if (libFp.has(fp) || !fp) continue;
    const creator = members.map((id) => byId.get(id)!).find((p) => p?.isAdmin);
    if (!creator && members.length < 2) continue;
    // quién da nombre a la rutina: el creador de la app, o la cuenta pública más antigua del grupo
    const owner = creator ?? members.map((id) => byId.get(id)!).filter((p) => p && !p.isPrivate).sort((a, b) => +a.createdAt - +b.createdAt)[0];
    if (!owner) continue;
    const r = await getRoutine(db, owner.id);
    if (!r) continue;
    community.push({ ownerId: owner.id, ownerName: owner.name, name: r.name && r.name !== 'Mi rutina' ? r.name : `Rutina de ${owner.name}`, users: members.length, creator: !!creator, mine: members.includes(viewerId),
      days: r.days.filter((d) => d.items.length) });
  }
  community.sort((a, b) => Number(b.creator) - Number(a.creator) || b.users - a.users);
  return { library, community };
}

/** Pone una rutina predeterminada (sustituye la que hubiera, los 7 días). */
export async function applyLibraryRoutine(db: DB, userId: string, slug: string) {
  const r = librarySlug(slug);
  if (!r) throw new HttpError(404, 'Esa rutina no existe');
  const id = await ensureRoutine(db, userId);
  for (let w = 1; w <= 7; w++) await clearDay(db, userId, w);
  await applyTemplate(db, userId, r.days);
  await db.update(routines).set({ name: r.name }).where(eq(routines.id, id));
  return { name: r.name };
}

/** Copia una rutina de la comunidad (solo las que salen en el catálogo). */
export async function copyCommunityRoutine(db: DB, userId: string, ownerId: string) {
  if (ownerId === userId) throw new HttpError(400, 'Ya es tu rutina');
  const { community } = await routineCatalog(db, userId);
  const c = community.find((x) => x.ownerId === ownerId);
  if (!c) throw new HttpError(404, 'Esa rutina no está disponible');
  await copyRoutineTo(db, ownerId, userId);
  await db.update(routines).set({ name: c.name }).where(eq(routines.userId, userId));
  return { name: c.name };
}

