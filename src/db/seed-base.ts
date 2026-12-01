import { sql } from 'drizzle-orm';
import type { DB } from './index';
import { exercises } from './schema';

export const BASE_EXERCISES: { name: string; muscle: string }[] = [
  { name: 'Sentadilla', muscle: 'Pierna' },
  { name: 'Peso muerto', muscle: 'Espalda' },
  { name: 'Press banca', muscle: 'Pecho' },
  { name: 'Press militar', muscle: 'Hombro' },
  { name: 'Dominadas', muscle: 'Espalda' },
  { name: 'Remo con barra', muscle: 'Espalda' },
  { name: 'Hip thrust', muscle: 'Pierna' },
  { name: 'Peso muerto rumano', muscle: 'Pierna' },
  { name: 'Prensa', muscle: 'Pierna' },
  { name: 'Zancadas', muscle: 'Pierna' },
  { name: 'Press inclinado con mancuernas', muscle: 'Pecho' },
  { name: 'Fondos', muscle: 'Pecho' },
  { name: 'Jalón al pecho', muscle: 'Espalda' },
  { name: 'Elevaciones laterales', muscle: 'Hombro' },
  { name: 'Curl de bíceps', muscle: 'Brazo' },
  { name: 'Extensión de tríceps', muscle: 'Brazo' },
  { name: 'Plancha (segundos)', muscle: 'Core' },
  { name: 'Swing con kettlebell', muscle: 'Cuerpo completo' },
];

/** Inserta los ejercicios base que falten. Se puede ejecutar varias veces sin duplicar. */
export async function seedBaseExercises(db: DB) {
  const existing = await db.select({ name: exercises.name }).from(exercises).where(sql`${exercises.userId} is null`);
  const have = new Set(existing.map((e) => e.name.toLowerCase()));
  const missing = BASE_EXERCISES.filter((e) => !have.has(e.name.toLowerCase()));
  if (missing.length) await db.insert(exercises).values(missing.map((e) => ({ ...e, userId: null })));
}
