import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { BASE_EXERCISES, seedBaseExercises } from '@/db/seed-base';
import { getRoutine } from '@/lib/routine';
import { applyLibraryRoutine, copyCommunityRoutine, routineCatalog } from '@/lib/routine-catalog';
import { LIBRARY, suggestedLevel } from '@/lib/routine-library';

let db: DB;
const ids: Record<string, string> = {};

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  await seedBaseExercises(db);
  for (const [name, isPrivate, isAdmin] of [['Izan', true, true], ['Ego', true, false], ['Ana', false, false], ['Bea', false, false], ['Nuevo', false, false]] as const) {
    const [u] = await db.insert(schema.users).values({ name, email: `${name}@x.es`, passwordHash: 'x', isPrivate, isAdmin }).returning();
    ids[name] = u.id;
  }
});

describe('rutinas predeterminadas', () => {
  it('todas usan ejercicios del catálogo y tienen nombre único', () => {
    const names = new Set(BASE_EXERCISES.map((e) => e.name));
    const missing = LIBRARY.flatMap((r) => r.days.flatMap((d) => d.exercises.map((x) => (typeof x === 'string' ? x : x.name)))).filter((n) => !names.has(n));
    expect(missing).toEqual([]);
    expect(new Set(LIBRARY.map((r) => r.slug)).size).toBe(LIBRARY.length);
    expect(LIBRARY.length).toBeGreaterThanOrEqual(10);
  });

  it('recomienda nivel según entrenos y rango', () => {
    expect(suggestedLevel(3, 1)).toBe('principiante');
    expect(suggestedLevel(50, 0.6)).toBe('intermedio');
    expect(suggestedLevel(120, 0.9)).toBe('avanzado');
  });

  it('se pone con un botón, sustituye la anterior y cuenta cuánta gente la usa', async () => {
    await applyLibraryRoutine(db, ids.Ana, 'ppl-6');
    await applyLibraryRoutine(db, ids.Ana, 'full-body-3'); // cambiar a otra
    const r = await getRoutine(db, ids.Ana);
    expect(r!.name).toBe('Cuerpo completo 3 días');
    expect(r!.days.filter((d) => d.items.length).map((d) => d.weekday)).toEqual([1, 3, 5]);
    await applyLibraryRoutine(db, ids.Bea, 'full-body-3');
    const { library } = await routineCatalog(db, ids.Nuevo);
    expect(library.find((x) => x.slug === 'full-body-3')!.users).toBe(2);
    expect((await routineCatalog(db, ids.Ana)).library.find((x) => x.slug === 'full-body-3')!.mine).toBe(true);
  });

  it('populares: la del creador siempre; las privadas solo si son del creador', async () => {
    await applyLibraryRoutine(db, ids.Izan, 'torso-pierna-4');
    // Izan retoca su rutina: deja de ser la predeterminada y pasa a ser «suya»
    const r = await getRoutine(db, ids.Izan);
    await db.delete(schema.routineItems).where(eq(schema.routineItems.id, r!.days[0].items[0].id));
    let { community } = await routineCatalog(db, ids.Nuevo);
    expect(community.map((c) => [c.ownerName, c.users, c.creator])).toEqual([['Izan', 1, true]]);
    await copyCommunityRoutine(db, ids.Ego, ids.Izan);
    ({ community } = await routineCatalog(db, ids.Nuevo));
    expect(community[0].users).toBe(2);
    await expect(copyCommunityRoutine(db, ids.Nuevo, ids.Ego)).rejects.toThrow(/no está disponible/); // Ego es privada
    await copyCommunityRoutine(db, ids.Nuevo, ids.Izan);
    expect((await getRoutine(db, ids.Nuevo))!.days.flatMap((d) => d.items).length).toBe(r!.days.flatMap((d) => d.items).length - 1);
  });
});
