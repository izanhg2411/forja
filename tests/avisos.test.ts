import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { createChallenge, respondChallenge } from '@/lib/challenges';
import { joinLeague } from '@/lib/league';
import { challengeNotice, dailyNotices, leagueOvertakes } from '@/lib/notices';
import { notify, saveSubscription, setPrefs, setPushSender, vapidKeys } from '@/lib/push';

describe('avisos push', () => {
  let db: DB;
  let ana: string, bea: string, banca: number;
  let sent: { endpoint: string; title: string; body: string }[] = [];
  let failWith: number | null = null;
  const today = '2026-12-03'; // jueves
  const lift = async (userId: string, date: string, weight: number, reps = 1) => {
    const [w] = await db.insert(schema.workouts).values({ userId, date }).returning();
    return (await db.insert(schema.sets).values({ workoutId: w.id, exerciseId: banca, weight, reps }).returning())[0].id;
  };
  const to = (id: string) => sent.filter((s) => s.endpoint === `https://push.example/${id}`);

  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    const mk = async (name: string) => (await db.insert(schema.users).values({ name, email: `${name}@x.es`, passwordHash: 'x', isPrivate: false }).returning())[0].id;
    ana = await mk('Ana López'); bea = await mk('Bea');
    banca = (await db.insert(schema.exercises).values({ name: 'Press banca', muscle: 'Pecho' }).returning())[0].id;
    for (const id of [ana, bea]) await saveSubscription(db, id, { endpoint: `https://push.example/${id}`, keys: { p256dh: 'k', auth: 'a' } });
    setPushSender(async (sub, payload) => {
      if (failWith) throw Object.assign(new Error('x'), { statusCode: failWith });
      const n = JSON.parse(payload); sent.push({ endpoint: sub.endpoint, title: n.title, body: n.body });
    });
  });
  afterAll(() => setPushSender(null));
  beforeEach(() => { sent = []; failWith = null; });

  it('genera las claves una vez y las reutiliza', async () => {
    const a = await vapidKeys(db), b = await vapidKeys(db);
    expect(a.publicKey).toBeTruthy();
    expect(b).toEqual(a);
  });

  it('te avisa cuando te retan y cuando aceptan tu reto', async () => {
    await db.insert(schema.follows).values({ followerId: ana, followingId: bea, status: 'accepted' }).onConflictDoNothing();
    const c = await createChallenge(db, { id: ana, isAdmin: false }, { opponentId: bea, exerciseId: banca, weeks: 2 });
    await challengeNotice(db, c.id, 'created');
    expect(to(bea).map((s) => s.title)).toEqual(['🏁 Ana te ha retado']);
    await respondChallenge(db, bea, c.id, true, today);
    await challengeNotice(db, c.id, 'accepted');
    expect(to(ana).map((s) => s.title)).toEqual(['✅ Bea ha aceptado tu reto']);
  });

  it('respeta los avisos que has desactivado', async () => {
    await setPrefs(db, bea, { retos: false });
    expect(await notify(db, bea, 'retos', { title: 't', body: 'b', url: '/' })).toBe(0);
    expect(await notify(db, bea, 'liga', { title: 't', body: 'b', url: '/' })).toBe(1);
    await setPrefs(db, bea, { retos: true });
  });

  it('avisa a quien adelantas en la liga, y solo entonces', async () => {
    await joinLeague(db, ana); await joinLeague(db, bea);
    // joinLeague guarda la fecha real de hoy; la fijamos al día de la prueba para que no dependa de cuándo se ejecute.
    await db.update(schema.leagueMembers).set({ joinedAt: new Date(`${today}T00:00:00Z`) });
    await lift(bea, '2026-12-01', 50); // Bea: 10 puntos
    await lift(ana, '2026-11-30', 40); // Ana: 10 puntos (empate)
    const s = await lift(ana, '2026-12-02', 40); // Ana: 20 puntos → adelanta a Bea
    expect(await leagueOvertakes(db, ana, s, today)).toEqual([bea]);
    expect(to(bea)[0].title).toBe('⚔️ Ana te ha adelantado en la liga');
    sent = [];
    const s2 = await lift(ana, '2026-12-02', 30); // mismo día, sin récord: no suma
    expect(await leagueOvertakes(db, ana, s2, today)).toEqual([]);
    expect(sent).toEqual([]);
  });

  it('avisos del día: resultado de la liga y pesarse, una sola vez', async () => {
    const monday = '2026-12-07';
    const first = await dailyNotices(db, monday);
    expect(first.liga).toBe(2);
    expect(to(ana).some((s) => s.title.includes('Plata'))).toBe(true); // Ana fue primera en bronce: sube
    expect(first.peso).toBe(2);
    sent = [];
    const again = await dailyNotices(db, monday);
    expect(again).toEqual({ liga: 0, retos: 0, peso: 0 });
    await db.insert(schema.bodyWeights).values({ userId: ana, date: '2026-12-10', weightKg: 80 });
    const later = await dailyNotices(db, '2026-12-14'); // otra semana: Bea toca; Ana se pesó hace 4 días
    expect(later.peso).toBe(1);
  });

  it('avisa del final de un reto con el resultado', async () => {
    await lift(bea, '2026-12-08', 50); await lift(bea, '2026-12-10', 60); // Bea mejora un 20 %; Ana no entrena
    const r = await dailyNotices(db, '2026-12-17'); // el reto acabó el 16
    expect(r.retos).toBe(2);
    expect(to(bea)[0].title).toMatch(/Has ganado el reto a Ana/);
  });

  it('borra el móvil si ya no acepta avisos', async () => {
    failWith = 410;
    await notify(db, bea, null, { title: 't', body: 'b', url: '/' });
    expect(await db.select().from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, bea))).toEqual([]);
  });
});
