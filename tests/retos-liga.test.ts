import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq, isNull } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { challengeScore, createChallenge, listChallenges, respondChallenge } from '@/lib/challenges';
import { closeWeeks, joinLeague, leagueView, mondayOf, moves } from '@/lib/league';

describe('reto: gana quien más mejora en %', () => {
  it('compara contra el PR del inicio', () => {
    // A: PR 100 → 105 (+5%). B: PR 60 → 66 (+10%): gana B aunque levante menos
    expect(challengeScore([{ date: '2026-12-05', weight: 105, reps: 1 }], 100).pct).toBe(5);
    expect(challengeScore([{ date: '2026-12-05', weight: 66, reps: 1 }], 60).pct).toBe(10);
  });
  it('sin PR previo cuenta desde su primera sesión; si empeora, 0%', () => {
    expect(challengeScore([{ date: '2026-12-01', weight: 50, reps: 1 }, { date: '2026-12-08', weight: 55, reps: 1 }], null).pct).toBe(10);
    expect(challengeScore([{ date: '2026-12-01', weight: 90, reps: 1 }], 100).pct).toBe(0);
    expect(challengeScore([], 100).pct).toBeNull();
  });
});

describe('liga: suben y bajan', () => {
  it('con 6 o más suben 3 y bajan 3', () => expect(moves([90, 80, 70, 60, 50, 40], 1)).toEqual([1, 1, 1, -1, -1, -1]));
  it('con pocos sube el primero y baja quien no hizo nada', () => expect(moves([50, 30, 0], 1)).toEqual([1, 0, -1]));
  it('en bronce no se baja ni en diamante se sube', () => {
    expect(moves([0, 0], 0)).toEqual([0, 0]);
    expect(moves([90, 10], 4)).toEqual([0, 0]);
  });
  it('lunes de la semana', () => expect(mondayOf('2026-12-03')).toBe('2026-11-30'));
});

describe('retos y liga en la base de datos', () => {
  let db: DB;
  let ana: string, bea: string, banca: number;
  const today = '2026-12-03';
  const lift = async (userId: string, date: string, weight: number, reps = 1) => {
    const [w] = await db.insert(schema.workouts).values({ userId, date }).returning();
    await db.insert(schema.sets).values({ workoutId: w.id, exerciseId: banca, weight, reps });
  };
  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    const mk = async (name: string) => (await db.insert(schema.users).values({ name, email: `${name}@x.es`, passwordHash: 'x', isPrivate: true }).returning())[0].id;
    ana = await mk('Ana'); bea = await mk('Bea');
    banca = (await db.insert(schema.exercises).values({ name: 'Press banca', muscle: 'Pecho' }).returning())[0].id;
  });

  it('hay que seguir a alguien privado para retarle', async () => {
    await expect(createChallenge(db, { id: ana, isAdmin: false }, { opponentId: bea, exerciseId: banca, weeks: 4 })).rejects.toThrow(/seguirle/);
  });

  it('reto completo: el que más mejora en % va primero', async () => {
    await db.insert(schema.follows).values({ followerId: ana, followingId: bea, status: 'accepted' });
    await lift(ana, '2026-11-01', 100); await lift(bea, '2026-11-01', 60);
    const { id } = await createChallenge(db, { id: ana, isAdmin: false }, { opponentId: bea, exerciseId: banca, weeks: 2 });
    await expect(createChallenge(db, { id: ana, isAdmin: false }, { opponentId: bea, exerciseId: banca, weeks: 2 })).rejects.toThrow(/abierto/);
    await expect(respondChallenge(db, ana, id, true, today)).rejects.toThrow();
    await respondChallenge(db, bea, id, true, today);
    await lift(ana, '2026-12-05', 105); await lift(bea, '2026-12-05', 66);
    const [c] = await listChallenges(db, ana, '2026-12-06');
    expect(c).toMatchObject({ status: 'active', endDate: '2026-12-16', leader: 'other' });
    expect(c.me.pct).toBe(5); expect(c.other.pct).toBe(10);
    const [fin] = await listChallenges(db, bea, '2026-12-20');
    expect(fin).toMatchObject({ status: 'finished', leader: 'me' });
  });

  it('liga: puntos en directo y cierre de semana con ascenso', async () => {
    await joinLeague(db, ana); await joinLeague(db, bea);
    await db.update(schema.leagueMembers).set({ joinedAt: new Date('2026-11-20T00:00:00Z') });
    // semana del 23 al 29 nov: Ana entrena 3 días (30 + 15 bonus), Bea ninguno
    await lift(ana, '2026-11-23', 50); await lift(ana, '2026-11-25', 50); await lift(ana, '2026-11-27', 50);
    const v = await leagueView(db, ana, today);
    expect(v!.division).toBe(1); // ha subido a plata al cerrar la semana pasada
    expect(v!.last).toMatchObject({ place: 1, move: 1, points: 45 });
    const bv = await leagueView(db, bea, today);
    expect(bv!.division).toBe(0);
    await closeWeeks(db, today); // cerrar dos veces no duplica
    expect((await db.select().from(schema.leagueResults).where(eq(schema.leagueResults.userId, ana))).length).toBeGreaterThanOrEqual(1);
    expect((await db.select().from(schema.exercises).where(isNull(schema.exercises.userId))).length).toBe(1);
  });
});
