import { and, asc, eq, isNotNull, or, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { follows, users } from '@/db/schema';
import { currentWeight } from './body';
import { strengthProfile } from './profile';

/** Clave para comparar gimnasios: «  McFit  Bilbao » y «mcfit bilbao» son el mismo. */
export const gymKey = (g: string) => g.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');

/** Gimnasios ya escritos y cuánta gente hay en cada uno (para sugerirlos y confirmar que coincide). */
export async function gymNames(db: DB) {
  const rows = await db.select({ gym: users.gym }).from(users).where(and(isNotNull(users.gym), eq(users.isDemo, false))).orderBy(asc(users.gym)).limit(2000);
  const byKey = new Map<string, { name: string; count: number }>();
  for (const r of rows) { const k = gymKey(r.gym!); const e = byKey.get(k); if (e) e.count++; else byKey.set(k, { name: r.gym!, count: 1 }); }
  return [...byKey.values()];
}

/** Ranking de tu gimnasio: cuentas públicas del mismo gym, las privadas que sigues (aceptadas) y tú. */
export async function gymRanking(db: DB, viewerId: string) {
  const [me] = await db.select({ gym: users.gym }).from(users).where(eq(users.id, viewerId)).limit(1);
  if (!me?.gym) return { gym: null, members: [] };
  const key = gymKey(me.gym);
  const rows = await db.select({ id: users.id, name: users.name, gender: users.gender })
    .from(users)
    .where(and(sql`lower(regexp_replace(trim(${users.gym}), '\\s+', ' ', 'g')) = ${key}`, or(eq(users.isPrivate, false), eq(users.id, viewerId), sql`exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followingId} = ${users.id} and ${follows.status} = 'accepted')`)))
    .limit(200);
  const members = await Promise.all(rows.map(async (u) => {
    const p = await strengthProfile(db, u.id, u.gender, (await currentWeight(db, u.id))?.weightKg ?? null, false);
    return { ...u, me: u.id === viewerId, overall: p.overall, ranks: p.ranks };
  }));
  members.sort((a, b) => (b.overall?.level ?? -1) - (a.overall?.level ?? -1));
  return { gym: me.gym, members };
}
