import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { BASE_EXERCISES, seedBaseExercises } from '@/db/seed-base';
import { adminOverview, adminUser, adminUsers } from '@/lib/admin';
import { addSet, HttpError, listExercises } from '@/lib/data';
import { createDemoUser } from '@/lib/demo';
import { isOwnerEmail, setupOwner } from '@/lib/owner';
import {
  addRoutineItem, applyTemplate, copyDay, copyRoutineTo, getRoutine, planForWorkout, removeRoutineItem, setDayTitle, startFromRoutine, updateRoutineItem, weekdayOf,
} from '@/lib/routine';
import { OWNER_ROUTINE } from '@/lib/templates';

let db: DB;
let ana: string, beto: string;
const status = async (p: Promise<unknown>) => p.then(() => 200, (e) => (e instanceof HttpError ? e.status : 500));

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  // catálogo antiguo con nombres viejos, para comprobar que se renombran sin duplicar
  await db.insert(schema.exercises).values([{ name: 'Prensa', muscle: 'Pierna', userId: null }, { name: 'Curl de bíceps', muscle: 'Brazo', userId: null }]);
  await seedBaseExercises(db);
  await seedBaseExercises(db);
  [{ id: ana }] = await db.insert(schema.users).values({ name: 'Ana', email: 'ana@x.es', passwordHash: 'x' }).returning();
  [{ id: beto }] = await db.insert(schema.users).values({ name: 'Beto', email: 'beto@x.es', passwordHash: 'x' }).returning();
});

describe('catálogo', () => {
  it('no tiene nombres repetidos y renombra los antiguos', async () => {
    const names = BASE_EXERCISES.map((e) => e.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    const list = await listExercises(db, ana);
    expect(list.length).toBe(BASE_EXERCISES.length);
    const prensa = list.find((e) => e.name === 'Prensa en máquina')!;
    expect(prensa).toMatchObject({ muscle: 'Cuádriceps', equipment: 'Máquina' });
    expect(list.some((e) => e.name === 'Prensa')).toBe(false);
  });
  it('incluye todos los ejercicios de la rutina del dueño', async () => {
    const names = new Set((await listExercises(db, ana)).map((e) => e.name));
    for (const d of OWNER_ROUTINE) for (const x of d.exercises) expect(names).toContain(typeof x === 'string' ? x : x.name);
  });
});

describe('rutina', () => {
  it('se crea con 7 días y se edita', async () => {
    const bench = (await listExercises(db, ana)).find((e) => e.name === 'Press banca')!.id;
    const fly = (await listExercises(db, ana)).find((e) => e.name === 'Peck deck en máquina')!.id;
    await setDayTitle(db, ana, 2, 'Pecho');
    const a = await addRoutineItem(db, ana, 2, { exerciseId: bench, sets: 4, reps: '6-8' });
    const b = await addRoutineItem(db, ana, 2, { exerciseId: fly, sets: 3, reps: '12' });
    let r = (await getRoutine(db, ana))!;
    expect(r.days).toHaveLength(7);
    expect(r.days[1]).toMatchObject({ label: 'Martes', title: 'Pecho' });
    expect(r.days[1].items.map((i) => i.id)).toEqual([a.id, b.id]);

    await updateRoutineItem(db, ana, b.id, { move: 'up', sets: 2 });
    r = (await getRoutine(db, ana))!;
    expect(r.days[1].items.map((i) => [i.id, i.sets])).toEqual([[b.id, 2], [a.id, 4]]);

    await copyDay(db, ana, 2, 5);
    r = (await getRoutine(db, ana))!;
    expect(r.days[4].title).toBe('Pecho');
    expect(r.days[4].items.map((i) => i.exerciseId)).toEqual([fly, bench]);
  });

  it('nadie puede tocar la rutina de otro', async () => {
    const item = (await getRoutine(db, ana))!.days[1].items[0];
    expect(await status(updateRoutineItem(db, beto, item.id, { sets: 9 }))).toBe(404);
    expect(await status(removeRoutineItem(db, beto, item.id))).toBe(404);
    const own = await db.insert(schema.exercises).values({ name: 'Secreto', muscle: 'Core', userId: ana }).returning();
    expect(await status(addRoutineItem(db, beto, 1, { exerciseId: own[0].id, sets: 3, reps: '10' }))).toBe(404);
    expect(await status(setDayTitle(db, beto, 8, 'x'))).toBe(400);
  });

  it('empieza el entrenamiento del día y lleva la cuenta del plan', async () => {
    const w = await startFromRoutine(db, ana, 2, '2026-12-01');
    expect((await startFromRoutine(db, ana, 2, '2026-12-01')).id).toBe(w.id); // no duplica
    const [row] = await db.select().from(schema.workouts).where(eq(schema.workouts.id, w.id));
    expect(row.title).toBe('Pecho');
    const plan = (await planForWorkout(db, ana, w.id, row.routineDayId))!;
    const first = plan.items[0];
    await addSet(db, ana, w.id, { exerciseId: first.exerciseId, weight: 20, reps: 12, rpe: null });
    const after = (await planForWorkout(db, ana, w.id, row.routineDayId))!;
    expect(after.items[0].done).toBe(1);
    expect(await planForWorkout(db, beto, w.id, row.routineDayId)).toBeNull();
  });

  it('calcula el día de la semana', () => {
    expect(weekdayOf('2026-12-01')).toBe(2); // martes
    expect(weekdayOf('2026-12-06')).toBe(7); // domingo
  });
});

describe('dueño y admin', () => {
  it('reconoce el correo del dueño solo por su hash', () => {
    expect(isOwnerEmail('izanelgarrapatoso@gmail.com')).toBe(true);
    expect(isOwnerEmail('  IzanElGarrapatoso@Gmail.com ')).toBe(true);
    expect(isOwnerEmail('otro@gmail.com')).toBe(false);
  });

  it('sin cuenta del dueño no hace nada; con ella, admin y su rutina una sola vez', async () => {
    expect(await setupOwner(db)).toMatch(/sin cuenta/);
    const [{ id }] = await db.insert(schema.users).values({ name: 'Izan', email: 'izanelgarrapatoso@gmail.com', passwordHash: 'x' }).returning();
    expect(await setupOwner(db)).toBe('admin y rutina cargados');
    expect(await setupOwner(db)).toBe('admin al día');
    const r = (await getRoutine(db, id))!;
    expect(r.days.map((d) => d.items.length)).toEqual([0, 5, 6, 0, 6, 6, 6]);
    expect(r.days[6].title).toBe('Espalda y bíceps');
    const [u] = await db.select().from(schema.users).where(eq(schema.users.id, id));
    expect(u.isAdmin).toBe(true);
    // si cambia su rutina, no se le vuelve a pisar
    await applyTemplate(db, id, [{ weekday: 1, title: 'Extra', exercises: ['Sentadilla'] }]);
    await setupOwner(db);
    expect((await getRoutine(db, id))!.days[0].title).toBe('Extra');
  });

  it('el admin puede ponerle su rutina a otro usuario', async () => {
    const [izan] = await db.select().from(schema.users).where(eq(schema.users.email, 'izanelgarrapatoso@gmail.com'));
    const own = await db.insert(schema.exercises).values({ name: 'Mi ejercicio raro', muscle: 'Core', userId: izan.id }).returning();
    await addRoutineItem(db, izan.id, 1, { exerciseId: own[0].id, sets: 2, reps: '10' });
    const res = await copyRoutineTo(db, izan.id, beto);
    expect(res.skipped).toBe(1); // su ejercicio propio no se copia
    const r = (await getRoutine(db, beto))!;
    expect(r.days[1]).toMatchObject({ title: 'Pecho y tríceps' });
    expect(r.days.map((d) => d.items.length)).toEqual([1, 5, 6, 0, 6, 6, 6]);
    const [{ id: vacio }] = await db.insert(schema.users).values({ name: 'Vacío', email: 'vacio@x.es', passwordHash: 'x' }).returning();
    expect(await status(copyRoutineTo(db, vacio, beto))).toBe(409); // sin rutina no hay nada que copiar
    await db.delete(schema.users).where(eq(schema.users.id, vacio));
  });

  it('el panel cuenta usuarios reales y separa las demos', async () => {
    await createDemoUser(db, '2026-12-01', 'x');
    const o = await adminOverview(db, '2026-12-01', false);
    expect(o.users).toBe(3);
    expect(o.demoUsers).toBe(1);
    expect(o.signups).toHaveLength(30);
    expect((await adminOverview(db, '2026-12-01', true)).users).toBe(4);
    const list = await adminUsers(db, false);
    expect(list.map((u) => u.name).sort()).toEqual(['Ana', 'Beto', 'Izan']);
    expect(list.find((u) => u.name === 'Ana')!.workouts).toBe(1);
    expect((await adminUser(db, ana))!.top[0].sets).toBe(1);
  });

  it('borrar un usuario borra todo lo suyo', async () => {
    await db.delete(schema.users).where(eq(schema.users.id, ana));
    expect(await getRoutine(db, ana)).toBeNull();
    expect((await db.select().from(schema.workouts).where(eq(schema.workouts.userId, ana))).length).toBe(0);
  });
});
