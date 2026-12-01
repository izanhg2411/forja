import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { seedBaseExercises } from '@/db/seed-base';
import { addSet, createWorkout, getWorkoutDetail, HttpError, listExercises } from '@/lib/data';
import { applyTemplate } from '@/lib/routine';
import {
  areFriends, friendsOverview, isOnline, lastSeenText, pendingCount, relation, removeFriend, respondRequest, searchUsers, sendRequest, userStreak,
} from '@/lib/social';
import { OWNER_ROUTINE } from '@/lib/templates';

let db: DB;
let izan: string, ego: string, lucia: string, demo: string;
const status = async (p: Promise<unknown>) => p.then(() => 200, (e) => (e instanceof HttpError ? e.status : 500));

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  await seedBaseExercises(db);
  const mk = async (name: string, email: string, isDemo = false) =>
    (await db.insert(schema.users).values({ name, email, passwordHash: 'x', isDemo }).returning())[0].id;
  izan = await mk('Izan', 'izan@x.es');
  ego = await mk('EGO', 'ego@x.es');
  lucia = await mk('Lucía', 'lucia@x.es');
  demo = await mk('Atleta demo', 'demo-1@forja.demo', true);
});

describe('amigos', () => {
  it('busca por nombre, nunca por correo, y sin demos ni a uno mismo', async () => {
    expect((await searchUsers(db, izan, 'eg')).map((r) => r.name)).toEqual(['EGO']);
    expect(await searchUsers(db, izan, 'ego@x')).toEqual([]);
    expect(await searchUsers(db, izan, 'izan')).toEqual([]);
    expect(await searchUsers(db, izan, 'atleta')).toEqual([]);
    expect(await searchUsers(db, izan, 'e')).toEqual([]); // mínimo 2 letras
    expect(await searchUsers(db, izan, '%')).toEqual([]);
  });

  it('solicitud, aceptar y quitar', async () => {
    expect(await sendRequest(db, izan, ego)).toBe('sent');
    expect(await status(sendRequest(db, izan, ego))).toBe(409);
    expect((await relation(db, ego, izan)).state).toBe('received');
    expect(await pendingCount(db, ego)).toBe(1);
    expect((await searchUsers(db, izan, 'ego'))[0].state).toBe('sent');
    expect(await status(respondRequest(db, izan, ego, true))).toBe(404); // solo acepta quien la recibe
    await respondRequest(db, ego, izan, true);
    expect(await areFriends(db, izan, ego)).toBe(true);
    expect(await pendingCount(db, ego)).toBe(0);
    expect(await status(sendRequest(db, ego, izan))).toBe(409);
    expect(await status(sendRequest(db, izan, izan))).toBe(400);
    expect(await status(sendRequest(db, izan, demo))).toBe(404);
  });

  it('si los dos se mandan solicitud, quedan como amigos', async () => {
    await sendRequest(db, lucia, izan);
    expect(await sendRequest(db, izan, lucia)).toBe('friends');
    await removeFriend(db, izan, lucia);
    expect(await areFriends(db, izan, lucia)).toBe(false);
    await sendRequest(db, izan, lucia);
    await respondRequest(db, lucia, izan, false); // rechazar
    expect((await relation(db, izan, lucia)).state).toBe('none');
  });

  it('conectado y última vez', () => {
    const now = new Date('2026-12-01T15:00:00Z');
    expect(isOnline(new Date('2026-12-01T14:57:00Z'), now)).toBe(true);
    expect(isOnline(new Date('2026-12-01T14:50:00Z'), now)).toBe(false);
    expect(lastSeenText(new Date('2026-12-01T14:50:00Z'), now)).toBe('Hace 10 min');
    expect(lastSeenText(new Date('2026-11-30T12:00:00Z'), now)).toBe('Ayer');
    expect(lastSeenText(null, now)).toBe('Sin actividad');
  });

  it('racha con datos reales y lista de amigos', async () => {
    await applyTemplate(db, ego, OWNER_ROUTINE);
    const bench = (await listExercises(db, ego)).find((e) => e.name === 'Press banca')!.id;
    for (const day of ['2026-12-01', '2026-12-02']) {
      const w = await createWorkout(db, ego, { date: day, title: '' });
      await addSet(db, ego, w.id, { exerciseId: bench, weight: 60, reps: 8, rpe: null });
    }
    await createWorkout(db, ego, { date: '2026-12-04', title: 'vacío' }); // sin series: no cuenta
    const s = await userStreak(db, ego, '2026-12-04');
    expect(s).toMatchObject({ status: 'train_today', current: 4 });
    const o = await friendsOverview(db, izan, '2026-12-04');
    expect(o.friends.map((f) => f.name)).toEqual(['EGO']);
    expect(o.friends[0].streak.current).toBe(4);
  });

  it('calcula el descanso entre series', async () => {
    const bench = (await listExercises(db, ego)).find((e) => e.name === 'Press banca')!.id;
    const w = await createWorkout(db, ego, { date: '2026-12-05', title: '' });
    const a = await addSet(db, ego, w.id, { exerciseId: bench, weight: 60, reps: 8, rpe: null });
    const b = await addSet(db, ego, w.id, { exerciseId: bench, weight: 60, reps: 8, rpe: null });
    await db.update(schema.sets).set({ createdAt: new Date('2026-12-05T10:00:00Z') }).where(eq(schema.sets.id, a.id));
    await db.update(schema.sets).set({ createdAt: new Date('2026-12-05T10:01:45Z') }).where(eq(schema.sets.id, b.id));
    const d = await getWorkoutDetail(db, ego, w.id);
    expect(d.groups[0].sets.map((x) => x.restSec)).toEqual([null, 105]);
  });
});
