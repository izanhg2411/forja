import { randomBytes } from 'node:crypto';
import { and, eq, inArray, lt } from 'drizzle-orm';
import type { DB } from '@/db';
import { bodyWeights, exercises, sets, users, workouts } from '@/db/schema';
import { shiftDate } from './data';
import { applyTemplate } from './routine';
import { DEMO_ROUTINE } from './templates';

type Plan = { title: string; lifts: { name: string; start: number; step: number; reps: number[] }[] };

// Rutina de 3 días con progresión lineal suave, como la de alguien que lleva unos meses entrenando
const PLANS: Plan[] = [
  { title: 'Pierna', lifts: [
    { name: 'Sentadilla', start: 70, step: 2.5, reps: [5, 5, 5] },
    { name: 'Peso muerto rumano', start: 60, step: 2.5, reps: [8, 8, 8] },
    { name: 'Zancadas con mancuernas', start: 16, step: 1, reps: [10, 10] },
    { name: 'Plancha (segundos)', start: 0, step: 0, reps: [45, 45] },
  ] },
  { title: 'Empuje', lifts: [
    { name: 'Press banca', start: 55, step: 1.25, reps: [5, 5, 5] },
    { name: 'Press militar', start: 32.5, step: 1.25, reps: [6, 6, 6] },
    { name: 'Fondos en paralelas', start: 0, step: 0, reps: [10, 9, 8] },
    { name: 'Elevaciones laterales con mancuernas', start: 8, step: 0.5, reps: [12, 12, 12] },
  ] },
  { title: 'Tirón', lifts: [
    { name: 'Peso muerto', start: 90, step: 5, reps: [5, 5] },
    { name: 'Dominadas pronas', start: 0, step: 0, reps: [6, 6, 5] },
    { name: 'Remo con barra', start: 50, step: 2.5, reps: [8, 8, 8] },
    { name: 'Curl de bíceps con barra', start: 10, step: 0.5, reps: [10, 10] },
  ] },
];

const DAYS = [0, 2, 4]; // lunes, miércoles, viernes

/** Crea un usuario de demostración con ~10 semanas de historial y devuelve su id. */
export async function createDemoUser(db: DB, today: string, passwordHash: string) {
  // los usuarios de demo caducan a las 24 h; se borran al crear otro
  await db.delete(users).where(and(eq(users.isDemo, true), lt(users.createdAt, new Date(Date.now() - 86400000))));

  const [user] = await db.insert(users).values({
    name: 'Atleta demo',
    email: `demo-${randomBytes(6).toString('hex')}@forja.demo`,
    passwordHash,
    isDemo: true,
    gender: 'hombre', birthDate: '1999-04-12', heightCm: 178, isPrivate: false, showBodyStats: true, onboardedAt: new Date(),
  }).returning({ id: users.id });

  const names = [...new Set(PLANS.flatMap((p) => p.lifts.map((l) => l.name)))];
  const exRows = await db.select({ id: exercises.id, name: exercises.name }).from(exercises).where(inArray(exercises.name, names));
  const exId = new Map(exRows.map((e) => [e.name, e.id]));

  const monday0 = shiftDate(today, -((new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7) - 7 * 9);
  let rnd = 7;
  const noise = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };

  let session = 0;
  for (let week = 0; week < 10; week++) {
    for (let d = 0; d < 3; d++) {
      const date = shiftDate(monday0, week * 7 + DAYS[d]);
      if (date > today) continue;
      if (week === 5 && d === 2) continue; // una semana con un día perdido, como en la vida real
      const plan = PLANS[session % 3];
      session++;
      const [w] = await db.insert(workouts).values({
        userId: user.id, date, title: plan.title,
        notes: week >= 8 && plan.title === 'Pierna' ? 'Buenas sensaciones, la sentadilla subió rápida.' : '',
      }).returning({ id: workouts.id });
      const values: (typeof sets.$inferInsert)[] = [];
      for (const lift of plan.lifts) {
        const id = exId.get(lift.name);
        if (!id) continue;
        // semana de descarga en la 6: un poco menos de peso
        const level = week >= 6 ? week - 1 : week;
        const weight = lift.start ? lift.start + lift.step * level * (week === 6 ? 0.6 : 1) : 0;
        lift.reps.forEach((r, i) => {
          const reps = lift.start === 0 && lift.name !== 'Plancha (segundos)' ? r + Math.floor(week / 3) : r;
          values.push({ workoutId: w.id, exerciseId: id, weight: Math.round(weight * 4) / 4, reps, rpe: i === lift.reps.length - 1 ? Math.min(10, 7 + Math.round(noise() * 2 * 2) / 2) : null });
        });
      }
      if (values.length) await db.insert(sets).values(values);
    }
  }
  // peso: de 81 a 78,6 kg en 10 semanas
  await db.insert(bodyWeights).values(Array.from({ length: 6 }, (_, i) => ({
    userId: user.id, date: shiftDate(monday0, i * 14), weightKg: Math.round((81 - i * 0.5 + (i % 2) * 0.1) * 10) / 10,
  })).filter((w) => w.date <= today));
  await applyTemplate(db, user.id, DEMO_ROUTINE);
  return user.id;
}
