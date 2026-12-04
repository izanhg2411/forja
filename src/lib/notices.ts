import { and, eq, gte, lt, max } from 'drizzle-orm';
import type { DB } from '@/db';
import { bodyWeights, challenges, exercises, leagueMembers, leagueResults, notifyPrefs, pushSubscriptions, users } from '@/db/schema';
import { challengeScore, setsOf } from './challenges';
import { shiftDate } from './data';
import { closeWeeks, DIVISIONS, leagueOrder, mondayOf, setsUntil, weekPoints } from './league';
import { notify } from './push';

// Los textos de cada aviso, en un solo sitio.

const nameOf = async (db: DB, id: string) => (await db.select({ name: users.name }).from(users).where(eq(users.id, id)))[0]?.name ?? 'Alguien';
const first = (name: string) => name.split(' ')[0];

/** Te han retado / han aceptado tu reto. */
export async function challengeNotice(db: DB, id: number, event: 'created' | 'accepted') {
  const [c] = await db.select({ c: challenges, exercise: exercises.name }).from(challenges).innerJoin(exercises, eq(exercises.id, challenges.exerciseId)).where(eq(challenges.id, id));
  if (!c) return;
  if (event === 'created') {
    const who = first(await nameOf(db, c.c.creatorId));
    await notify(db, c.c.opponentId, 'retos', {
      title: `🏁 ${who} te ha retado`, body: `${c.exercise} · ${c.c.weeks} semanas. Gana quien más mejore su PR en %. ¿Aceptas?`, url: '/social/retos', tag: `reto-${id}`,
    });
  } else {
    const who = first(await nameOf(db, c.c.opponentId));
    await notify(db, c.c.creatorId, 'retos', {
      title: `✅ ${who} ha aceptado tu reto`, body: `${c.exercise} durante ${c.c.weeks} semanas. Empieza hoy: a por ese PR.`, url: '/social/retos', tag: `reto-${id}`,
    });
  }
}

/**
 * Tras apuntar una serie: a quién de tu división has adelantado esta semana en la liga.
 * Compara tus puntos sin esa serie y con ella; avisa a quien estaba por encima o empatado y ahora queda por debajo.
 */
export async function leagueOvertakes(db: DB, userId: string, setId: number, today: string) {
  const [me] = await db.select().from(leagueMembers).where(eq(leagueMembers.userId, userId));
  if (!me) return [];
  const group = await db.select({ userId: leagueMembers.userId, name: users.name }).from(leagueMembers).innerJoin(users, eq(users.id, leagueMembers.userId))
    .where(eq(leagueMembers.division, me.division));
  if (group.length < 2) return [];
  const monday = mondayOf(today);
  const all = await setsUntil(db, group.map((g) => g.userId), today);
  const mine = all.get(userId) ?? [];
  const before = weekPoints(mine.filter((s) => s.id !== setId), monday, today).points;
  const now = weekPoints(mine, monday, today);
  if (now.points <= before) return [];
  const table = leagueOrder(group.map((g) => ({ ...g, ...(g.userId === userId ? now : weekPoints(all.get(g.userId) ?? [], monday, today)) })));
  const place = table.findIndex((t) => t.userId === userId) + 1;
  const myName = first(group.find((g) => g.userId === userId)!.name);
  const passed = table.filter((t) => t.userId !== userId && t.points >= before && t.points < now.points);
  for (const t of passed) {
    await notify(db, t.userId, 'liga', {
      title: `⚔️ ${myName} te ha adelantado en la liga`, body: `Va ${place}º con ${now.points} puntos y tú tienes ${t.points}. Entrena para recuperar el puesto.`, url: '/social/liga', tag: 'liga-adelanto',
    });
  }
  return passed.map((t) => t.userId);
}

/** Avisos del día (los lanza el cron de Vercel una vez al día). Cada aviso se envía una sola vez. */
export async function dailyNotices(db: DB, today: string) {
  const out = { liga: 0, retos: 0, peso: 0 };

  // 1) liga: resultado de la semana que acaba de cerrar
  await closeWeeks(db, today);
  const lastWeek = shiftDate(mondayOf(today), -7);
  const results = await db.update(leagueResults).set({ notified: true })
    .where(and(eq(leagueResults.week, lastWeek), eq(leagueResults.notified, false))).returning();
  for (const r of results) {
    const d = DIVISIONS[r.division + r.move];
    const title = r.move > 0 ? `${d.emoji} ¡Has subido a ${d.name}!` : r.move < 0 ? `📉 Has bajado a ${d.name}` : `${d.emoji} Sigues en ${d.name}`;
    const body = `Quedaste ${r.place}º con ${r.points} puntos. Nueva semana: ${r.move < 0 ? 'a recuperar la división' : 'a por más'}.`;
    if (await notify(db, r.userId, 'liga', { title, body, url: '/social/liga', tag: 'liga-semana' })) out.liga++;
  }

  // 2) retos que terminaron (hasta hace 3 días, por si un día no se lanzó el cron)
  const ended = await db.update(challenges).set({ endNotified: true })
    .where(and(eq(challenges.status, 'active'), eq(challenges.endNotified, false), lt(challenges.endDate, today), gte(challenges.endDate, shiftDate(today, -3)))).returning();
  for (const c of ended) {
    const [ex] = await db.select({ name: exercises.name }).from(exercises).where(eq(exercises.id, c.exerciseId));
    const side = async (id: string, base: number | null) => ({ id, name: first(await nameOf(db, id)), pct: challengeScore(await setsOf(db, id, c.exerciseId, c.startDate, c.endDate!), base).pct ?? 0 });
    const [a, b] = await Promise.all([side(c.creatorId, c.creatorBase), side(c.opponentId, c.opponentBase)]);
    for (const [me, other] of [[a, b], [b, a]]) {
      const title = me.pct > other.pct ? `🏆 ¡Has ganado el reto a ${other.name}!` : me.pct < other.pct ? `🏁 ${other.name} ha ganado el reto` : `🤝 Empate en el reto con ${other.name}`;
      const body = `${ex?.name ?? 'Reto'}: tú +${me.pct}% · ${other.name} +${other.pct}%.${me.pct < other.pct ? ' ¿Revancha?' : ''}`;
      if (await notify(db, me.id, 'retos', { title, body, url: '/social/retos', tag: `reto-${c.id}` })) out.retos++;
    }
  }

  // 3) toca pesarse: 7 días o más sin pesarse, como mucho un aviso por semana
  const subs = await db.selectDistinct({ userId: pushSubscriptions.userId }).from(pushSubscriptions);
  for (const { userId } of subs) {
    const [p] = await db.select().from(notifyPrefs).where(eq(notifyPrefs.userId, userId));
    if (p && (!p.peso || (p.lastWeighReminder && p.lastWeighReminder > shiftDate(today, -7)))) continue;
    const [{ last }] = await db.select({ last: max(bodyWeights.date) }).from(bodyWeights).where(eq(bodyWeights.userId, userId));
    const days = last ? Math.round((Date.parse(today) - Date.parse(last)) / 86400000) : null;
    if (days != null && days < 7) continue;
    await db.insert(notifyPrefs).values({ userId, lastWeighReminder: today }).onConflictDoUpdate({ target: notifyPrefs.userId, set: { lastWeighReminder: today } });
    const body = days == null ? 'Apunta tu peso para ver tu evolución. Mejor por la mañana y en ayunas.' : `Hace ${days} días que no te pesas. Mejor por la mañana y en ayunas.`;
    if (await notify(db, userId, 'peso', { title: '⚖️ Toca pesarse', body, url: '/progreso#peso', tag: 'peso' })) out.peso++;
  }
  return out;
}
