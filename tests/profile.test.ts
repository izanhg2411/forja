import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { seedBaseExercises } from '@/db/seed-base';
import { ageOn, currentWeight, deleteWeight, logWeight, updateProfile, weightHistory } from '@/lib/body';
import { addSet, createWorkout, HttpError, listExercises } from '@/lib/data';
import { loadProfile } from '@/lib/profile';
import {
  canView, follow, followCounts, followList, followState, isOnline, lastSeenText, pendingCount, removeFollower, respondFollower, searchUsers, socialOverview, unfollow,
} from '@/lib/social';
import { levelFor, muscleRanks, overallRank, rankFor } from '@/lib/strength';

let db: DB;
let ana: string, beto: string, carla: string, demo: string;
const status = async (p: Promise<unknown>) => p.then(() => 200, (e) => (e instanceof HttpError ? e.status : 500));
const viewer = (id: string) => ({ id, isAdmin: false });
const today = '2026-12-01';

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  await seedBaseExercises(db);
  const mk = async (name: string, isPrivate: boolean, isDemo = false) =>
    (await db.insert(schema.users).values({ name, email: `${name}@x.es`, passwordHash: 'x', isPrivate, isDemo }).returning())[0].id;
  ana = await mk('Ana', false); // pública
  beto = await mk('Beto', true); // privada
  carla = await mk('Carla', false);
  demo = await mk('Demo', false, true);
});

describe('seguir', () => {
  it('cuenta pública: seguir es inmediato; privada: solicitud', async () => {
    expect(await follow(db, beto, ana)).toBe('following');
    expect(await follow(db, ana, beto)).toBe('pending');
    expect(await pendingCount(db, beto)).toBe(1);
    expect(await status(follow(db, ana, beto))).toBe(409);
    expect(await status(follow(db, ana, ana))).toBe(400);
    expect(await status(follow(db, ana, demo))).toBe(404);
  });

  it('solo los seguidores aceptados ven una cuenta privada', async () => {
    const b = { id: beto, isPrivate: true };
    expect(await canView(db, viewer(ana), b)).toBe(false);
    expect(await canView(db, viewer(carla), { id: ana, isPrivate: false })).toBe(true); // pública
    expect(await canView(db, { id: carla, isAdmin: true }, b)).toBe(true); // admin
    await respondFollower(db, beto, ana, true);
    expect(await canView(db, viewer(ana), b)).toBe(true);
    expect(await followCounts(db, beto)).toEqual({ followers: 1, following: 1 });
    expect((await followList(db, beto, 'followers', carla)).map((p) => p.name)).toEqual(['Ana']);
  });

  it('rechazar, quitar seguidor y dejar de seguir', async () => {
    await follow(db, carla, beto);
    await respondFollower(db, beto, carla, false);
    expect(await followState(db, carla, beto)).toBe('none');
    await removeFollower(db, beto, ana);
    expect(await followState(db, ana, beto)).toBe('none');
    await unfollow(db, beto, ana);
    expect(await followCounts(db, ana)).toEqual({ followers: 0, following: 0 });
    expect(await status(unfollow(db, beto, ana))).toBe(404);
  });

  it('al hacer pública la cuenta, las solicitudes se aceptan', async () => {
    await follow(db, ana, beto);
    expect(await followState(db, ana, beto)).toBe('pending');
    await updateProfile(db, beto, { isPrivate: false });
    expect(await followState(db, ana, beto)).toBe('following');
    await updateProfile(db, beto, { isPrivate: true });
  });

  it('busca por nombre con estado y candado', async () => {
    const r = await searchUsers(db, carla, 'be');
    expect(r).toEqual([{ id: beto, name: 'Beto', username: null, isPrivate: true, state: 'none' }]);
    expect(await searchUsers(db, carla, 'demo')).toEqual([]);
    const o = await socialOverview(db, ana, today);
    expect(o.following.map((f) => f.name)).toEqual(['Beto']);
  });

  it('conectado y última vez', () => {
    const now = new Date('2026-12-01T15:00:00Z');
    expect(isOnline(new Date('2026-12-01T14:57:00Z'), now)).toBe(true);
    expect(lastSeenText(new Date('2026-12-01T14:50:00Z'), now)).toBe('Hace 10 min');
    expect(lastSeenText(new Date('2026-11-30T12:00:00Z'), now)).toBe('Ayer');
  });
});

describe('datos corporales', () => {
  it('edad y peso con historial', async () => {
    expect(ageOn('2005-12-02', today)).toBe(20);
    expect(ageOn('2005-12-01', today)).toBe(21);
    await logWeight(db, ana, '2026-11-01', 64);
    await logWeight(db, ana, '2026-11-20', 63.4);
    await logWeight(db, ana, '2026-11-20', 63.2); // mismo día: sustituye
    expect((await weightHistory(db, ana)).map((w) => w.weightKg)).toEqual([64, 63.2]);
    expect((await currentWeight(db, ana))!.weightKg).toBe(63.2);
    const id = (await weightHistory(db, ana))[0].id;
    expect(await status(deleteWeight(db, beto, id))).toBe(404);
    await deleteWeight(db, ana, id);
    expect(await weightHistory(db, ana)).toHaveLength(1);
  });
});

describe('rangos de fuerza', () => {
  const b = (name: string, muscle: string, equipment: string, weight: number, reps: number) => ({ exerciseId: name.length, name, muscle, equipment, weight, reps });
  it('escala de rangos', () => {
    expect(rankFor(0.1).label).toBe('Hierro');
    expect(rankFor(0.56).label).toBe('Oro');
    expect(rankFor(1.3).label).toBe('Élite');
  });
  it('relativo al peso corporal y al género', () => {
    const bench = b('Press banca', 'Pecho', 'Barra', 100, 1);
    expect(levelFor(bench, 80, 'hombre')).toBeCloseTo(100 / 80 / 1.75);
    expect(levelFor(bench, 100, 'hombre')!).toBeLessThan(levelFor(bench, 80, 'hombre')!);
    expect(levelFor(bench, 80, 'mujer')!).toBeGreaterThan(levelFor(bench, 80, 'hombre')!);
    // peso corporal: se suma el propio peso
    expect(levelFor(b('Dominadas pronas', 'Espalda', 'Peso corporal', 0, 8), 80, 'hombre')).toBeGreaterThan(0.6);
    expect(levelFor(b('Plancha (segundos)', 'Core', 'Peso corporal', 0, 60), 80, 'hombre')).toBeNull();
  });
  it('cada músculo toma su mejor ejercicio; el global necesita 3', () => {
    const r = muscleRanks([b('Press banca', 'Pecho', 'Barra', 60, 8), b('Peck deck en máquina', 'Pecho', 'Máquina', 60, 10)], 80, 'hombre');
    const pecho = r.find((x) => x.muscle === 'Pecho')!;
    // la máquina da más «nivel», pero manda el peso libre: las máquinas no se pueden comparar entre gimnasios
    expect(pecho.best!.name).toBe('Press banca');
    expect(pecho.options.map((o) => o.name)).toEqual(['Peck deck en máquina', 'Press banca']);
    // tú eliges la que te representa
    const elegido = muscleRanks([b('Press banca', 'Pecho', 'Barra', 60, 8), b('Peck deck en máquina', 'Pecho', 'Máquina', 60, 10)], 80, 'hombre', { Pecho: 'Peck deck en máquina'.length });
    expect(elegido.find((x) => x.muscle === 'Pecho')).toMatchObject({ chosen: 'yo', best: { name: 'Peck deck en máquina' } });
    // sin peso libre, la mejor máquina
    expect(muscleRanks([b('Gemelo en máquina de pie', 'Gemelo', 'Máquina', 160, 12)], 80, 'hombre').find((x) => x.muscle === 'Gemelo')!.best!.name).toBe('Gemelo en máquina de pie');
    expect(r.find((x) => x.muscle === 'Femoral')!.rank).toBeNull();
    expect(overallRank(r)).toBeNull();
  });
});

describe('perfil', () => {
  it('privado: solo cabecera para quien no sigue; completo para seguidores y para uno mismo', async () => {
    const w = await createWorkout(db, beto, { date: '2026-11-30', title: 'Pecho' });
    const bench = (await listExercises(db, beto)).find((e) => e.name === 'Press banca')!.id;
    await addSet(db, beto, w.id, { exerciseId: bench, weight: 90, reps: 5, rpe: null });
    await db.update(schema.users).set({ gender: 'hombre', heightCm: 180, birthDate: '2000-01-01' }).where(eq(schema.users.id, beto));
    await logWeight(db, beto, '2026-11-30', 82);

    const outsider = await loadProfile(db, viewer(carla), beto, today);
    expect(outsider).toMatchObject({ name: 'Beto', visible: false, content: null, counts: { followers: 1 } }); // Ana le sigue desde antes

    const self = (await loadProfile(db, viewer(beto), beto, today))!;
    expect(self.content!.stats).toMatchObject({ age: 26, heightCm: 180, weightKg: 82 });
    expect(self.content!.strength.ranks.find((r) => r.muscle === 'Pecho')!.rank).not.toBeNull();
    expect(self.content!.totals.workouts).toBe(1);

    await follow(db, carla, beto);
    await respondFollower(db, beto, carla, true);
    const follower = (await loadProfile(db, viewer(carla), beto, today))!;
    expect(follower.visible).toBe(true);
    expect(follower.content!.stats).toBeNull(); // no ha activado mostrar sus datos
    await updateProfile(db, beto, { showBodyStats: true });
    expect((await loadProfile(db, viewer(carla), beto, today))!.content!.stats).toMatchObject({ weightKg: 82 });
    expect(await loadProfile(db, viewer(carla), demo, today)).toBeNull(); // las demos no tienen perfil visible
  });
});
