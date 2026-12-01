import { and, eq, isNull, sql } from 'drizzle-orm';
import type { DB } from './index';
import { exercises } from './schema';

type Base = { name: string; muscle: string; equipment: string };
const e = (muscle: string, equipment: string, ...names: string[]): Base[] => names.map((name) => ({ name, muscle, equipment }));

/** Catálogo base: lo ven todos los usuarios. Los nombres incluyen el agarre o la variante. */
export const BASE_EXERCISES: Base[] = [
  // Pecho
  ...e('Pecho', 'Barra', 'Press banca', 'Press banca con agarre cerrado', 'Press inclinado con barra', 'Press declinado con barra'),
  ...e('Pecho', 'Mancuernas', 'Press banca con mancuernas', 'Press inclinado con mancuernas', 'Aperturas con mancuernas', 'Aperturas inclinadas con mancuernas', 'Pullover con mancuerna'),
  ...e('Pecho', 'Máquina', 'Peck deck en máquina', 'Contractor en máquina', 'Press de pecho en máquina', 'Press inclinado en máquina'),
  ...e('Pecho', 'Polea', 'Cruces en polea alta', 'Cruces en polea baja', 'Cruces en polea a media altura'),
  ...e('Pecho', 'Multipower', 'Press inclinado en multipower'),
  ...e('Pecho', 'Peso corporal', 'Fondos en paralelas', 'Flexiones'),

  // Espalda
  ...e('Espalda', 'Barra', 'Peso muerto', 'Remo con barra', 'Remo con barra agarre supino', 'Remo en T', 'Remo Pendlay'),
  ...e('Espalda', 'Mancuernas', 'Remo con mancuerna a una mano', 'Remo con mancuernas en banco inclinado'),
  ...e('Espalda', 'Polea', 'Jalón al pecho con agarre abierto', 'Jalón al pecho con agarre cerrado', 'Jalón al pecho con agarre neutro', 'Jalón al pecho con agarre supino',
    'Jalón al pecho unilateral', 'Remo Gironda con agarre cerrado', 'Remo Gironda con agarre abierto', 'Remo en polea unilateral', 'Pullover en polea alta con cuerda'),
  ...e('Espalda', 'Máquina', 'Remo en máquina', 'Remo en máquina unilateral', 'Jalón en máquina', 'Remo en T con soporte de pecho', 'Remo alto unilateral', 'Lumbar en máquina'),
  ...e('Espalda', 'Peso corporal', 'Dominadas pronas', 'Dominadas supinas', 'Dominadas con agarre neutro', 'Hiperextensiones'),

  // Hombro
  ...e('Hombro', 'Barra', 'Press militar'),
  ...e('Hombro', 'Mancuernas', 'Press militar con mancuernas', 'Press Arnold', 'Elevaciones laterales con mancuernas', 'Elevaciones frontales con mancuernas', 'Pájaros con mancuernas'),
  ...e('Hombro', 'Polea', 'Laterales en polea', 'Face pull', 'Pájaros en polea cruzada'),
  ...e('Hombro', 'Máquina', 'Press de hombro en máquina', 'Laterales en máquina', 'Reverse fly en máquina'),
  ...e('Hombro', 'Barra', 'Encogimientos con barra'),
  ...e('Hombro', 'Mancuernas', 'Encogimientos con mancuernas'),

  // Bíceps
  ...e('Bíceps', 'Barra', 'Curl de bíceps con barra'),
  ...e('Bíceps', 'Barra Z', 'Curl con barra Z', 'Curl predicador con barra Z'),
  ...e('Bíceps', 'Mancuernas', 'Curl con mancuernas', 'Curl martillo con mancuernas', 'Curl inclinado con mancuernas', 'Curl concentrado', 'Curl predicador con mancuerna'),
  ...e('Bíceps', 'Polea', 'Curl Bayesian en polea', 'Curl predicador en polea con barra recta', 'Curl en polea con barra recta', 'Curl martillo en polea con cuerda'),
  ...e('Bíceps', 'Máquina', 'Curl predicador en máquina', 'Curl de bíceps unilateral en máquina'),

  // Tríceps
  ...e('Tríceps', 'Polea', 'Extensión de tríceps en polea con barra recta', 'Extensión de tríceps en polea con cuerda', 'Extensión de tríceps en polea con barra V',
    'Extensión de tríceps unilateral en polea', 'Extensión de tríceps por encima de la cabeza en polea', 'Extensión de tríceps unilateral agarre supino'),
  ...e('Tríceps', 'Barra Z', 'Press francés con barra Z'),
  ...e('Tríceps', 'Mancuernas', 'Extensión de tríceps por encima de la cabeza con mancuerna', 'Patada de tríceps con mancuerna'),
  ...e('Tríceps', 'Máquina', 'Fondos en máquina', 'Extensión de tríceps en máquina'),
  ...e('Tríceps', 'Peso corporal', 'Fondos entre bancos'),

  // Antebrazo
  ...e('Antebrazo', 'Barra', 'Curl de muñeca con barra', 'Curl invertido con barra'),
  ...e('Antebrazo', 'Mancuernas', 'Paseo del granjero'),

  // Cuádriceps
  ...e('Cuádriceps', 'Barra', 'Sentadilla', 'Sentadilla frontal', 'Sentadilla con barra baja'),
  ...e('Cuádriceps', 'Máquina', 'Prensa en máquina', 'Hack squat', 'Sentadilla péndulo', 'Extensión de cuádriceps en máquina', 'Sentadilla belt squat'),
  ...e('Cuádriceps', 'Multipower', 'Sentadilla en multipower'),
  ...e('Cuádriceps', 'Mancuernas', 'Sentadilla búlgara', 'Zancadas con mancuernas', 'Sentadilla goblet', 'Step-up con mancuernas'),

  // Femoral
  ...e('Femoral', 'Barra', 'Peso muerto rumano', 'Buenos días'),
  ...e('Femoral', 'Mancuernas', 'Peso muerto rumano con mancuernas'),
  ...e('Femoral', 'Máquina', 'Femoral en máquina sentado', 'Femoral en máquina tumbado', 'Femoral en máquina de pie unilateral'),
  ...e('Femoral', 'Peso corporal', 'Curl nórdico'),

  // Glúteo
  ...e('Glúteo', 'Barra', 'Hip thrust'),
  ...e('Glúteo', 'Máquina', 'Hip thrust en máquina', 'Patada de glúteo en máquina', 'Abductores en máquina'),
  ...e('Glúteo', 'Polea', 'Patada de glúteo en polea'),

  // Aductores
  ...e('Aductores', 'Máquina', 'Aductores en máquina'),

  // Gemelo
  ...e('Gemelo', 'Máquina', 'Gemelo en máquina de pie', 'Gemelo en máquina sentado', 'Gemelo en prensa'),
  ...e('Gemelo', 'Multipower', 'Gemelo de pie en multipower'),

  // Core
  ...e('Core', 'Peso corporal', 'Plancha (segundos)', 'Elevaciones de piernas colgado', 'Rueda abdominal', 'Crunch'),
  ...e('Core', 'Polea', 'Crunch en polea', 'Pallof press'),
  ...e('Core', 'Máquina', 'Crunch en máquina'),

  // Cuerpo completo
  ...e('Cuerpo completo', 'Kettlebell', 'Swing con kettlebell'),
  ...e('Cuerpo completo', 'Barra', 'Cargada de potencia'),
];

/** Nombres antiguos del catálogo base → nombre nuevo (se renombran conservando las series ya apuntadas). */
const RENAMES: [string, string][] = [
  ['Prensa', 'Prensa en máquina'],
  ['Curl de bíceps', 'Curl de bíceps con barra'],
  ['Elevaciones laterales', 'Elevaciones laterales con mancuernas'],
  ['Jalón al pecho', 'Jalón al pecho con agarre abierto'],
  ['Zancadas', 'Zancadas con mancuernas'],
  ['Fondos', 'Fondos en paralelas'],
  ['Dominadas', 'Dominadas pronas'],
  ['Extensión de tríceps', 'Extensión de tríceps en polea con cuerda'],
];

/**
 * Deja el catálogo base al día: renombra los antiguos, corrige grupo muscular y material,
 * e inserta los que falten. Se puede ejecutar en cada despliegue sin duplicar nada.
 */
export async function seedBaseExercises(db: DB) {
  const base = sql`${exercises.userId} is null`;
  const existing = await db.select({ id: exercises.id, name: exercises.name, muscle: exercises.muscle, equipment: exercises.equipment }).from(exercises).where(base);
  const byName = new Map(existing.map((x) => [x.name.toLowerCase(), x]));

  for (const [from, to] of RENAMES) {
    const old = byName.get(from.toLowerCase());
    if (old && !byName.has(to.toLowerCase())) {
      await db.update(exercises).set({ name: to }).where(eq(exercises.id, old.id));
      byName.delete(from.toLowerCase());
      byName.set(to.toLowerCase(), { ...old, name: to });
    }
  }

  const missing: Base[] = [];
  for (const b of BASE_EXERCISES) {
    const row = byName.get(b.name.toLowerCase());
    if (!row) missing.push(b);
    else if (row.muscle !== b.muscle || row.equipment !== b.equipment) {
      await db.update(exercises).set({ muscle: b.muscle, equipment: b.equipment }).where(and(eq(exercises.id, row.id), isNull(exercises.userId)));
    }
  }
  if (missing.length) await db.insert(exercises).values(missing.map((x) => ({ ...x, userId: null })));
}
