/**
 * Rangos de fuerza por músculo.
 *
 * Para cada ejercicio hay una referencia de nivel «élite» expresada como 1RM estimado ÷ peso corporal
 * (hombre adulto). El nivel de una marca es (1RM ÷ peso corporal) ÷ referencia, y cada músculo toma
 * el nivel de su mejor ejercicio. En mancuernas la referencia es por mancuerna; en ejercicios de peso
 * corporal se suma el propio peso. Para mujeres la referencia se reduce (60 % tren superior, 75 % tren
 * inferior), y para «otro» o sin indicar se usa un punto intermedio.
 *
 * Es orientativo: las máquinas y poleas cambian mucho de un gimnasio a otro. En las máquinas de discos
 * (hack squat, fondos, prensa) la referencia es más alta porque el recorrido y el carro quitan peso real.
 */
import { e1rm } from './calc';

export const RANKS = [
  { key: 'hierro', label: 'Hierro', min: 0, color: '#7d8590' },
  { key: 'bronce', label: 'Bronce', min: 0.25, color: '#c27c44' },
  { key: 'plata', label: 'Plata', min: 0.4, color: '#c9d1dc' },
  { key: 'oro', label: 'Oro', min: 0.55, color: '#f5c542' },
  { key: 'platino', label: 'Platino', min: 0.7, color: '#5fe3cf' },
  { key: 'diamante', label: 'Diamante', min: 0.85, color: '#7aa7ff' },
  // por encima de la referencia «élite» (1), dos escalones más: Élite queda para marcas de verdad excepcionales
  { key: 'maestro', label: 'Maestro', min: 1, color: '#a97bff' },
  { key: 'granmaestro', label: 'Gran Maestro', min: 1.15, color: '#ff7a59' },
  { key: 'elite', label: 'Élite', min: 1.3, color: '#ff5d8f' },
] as const;
export type Rank = (typeof RANKS)[number];

export function rankFor(level: number): Rank {
  let r: Rank = RANKS[0];
  for (const x of RANKS) if (level >= x.min) r = x;
  return r;
}

/** Referencia élite (1RM ÷ peso corporal, hombre) por ejercicio del catálogo. */
export const STANDARDS: Record<string, number> = {
  // Pecho
  'Press banca': 1.75, 'Press banca con agarre cerrado': 1.5, 'Press inclinado con barra': 1.5, 'Press declinado con barra': 1.8,
  'Press banca con mancuernas': 0.65, 'Press inclinado con mancuernas': 0.6, 'Aperturas con mancuernas': 0.35, 'Aperturas inclinadas con mancuernas': 0.32,
  'Pullover con mancuerna': 0.45, 'Peck deck en máquina': 0.9, 'Contractor en máquina': 0.9, 'Press de pecho en máquina': 1.5, 'Press inclinado en máquina': 1.3,
  'Cruces en polea alta': 0.4, 'Cruces en polea baja': 0.35, 'Cruces en polea a media altura': 0.38, 'Press inclinado en multipower': 1.5,
  'Fondos en paralelas': 1.9, 'Flexiones': 1.5,
  // Espalda
  'Peso muerto': 2.75, 'Remo con barra': 1.5, 'Remo con barra agarre supino': 1.5, 'Remo en T': 1.3, 'Remo Pendlay': 1.4,
  'Remo con mancuerna a una mano': 0.8, 'Remo con mancuernas en banco inclinado': 0.6,
  'Jalón al pecho con agarre abierto': 1.55, 'Jalón al pecho con agarre cerrado': 1.6, 'Jalón al pecho con agarre neutro': 1.6, 'Jalón al pecho con agarre supino': 1.6,
  'Jalón al pecho unilateral': 0.65, 'Remo Gironda con agarre cerrado': 1.5, 'Remo Gironda con agarre abierto': 1.4, 'Remo en polea unilateral': 0.65,
  'Pullover en polea alta con cuerda': 0.65, 'Remo en máquina': 1.4, 'Remo en máquina unilateral': 0.85, 'Jalón en máquina': 1.4,
  'Remo en T con soporte de pecho': 1.2, 'Remo alto unilateral': 0.85, 'Lumbar en máquina': 1.5,
  'Dominadas pronas': 1.9, 'Dominadas supinas': 2.0, 'Dominadas con agarre neutro': 1.95, 'Hiperextensiones': 1.6,
  // Hombro
  'Press militar': 1.1, 'Press militar con mancuernas': 0.55, 'Press Arnold': 0.4, 'Elevaciones laterales con mancuernas': 0.25,
  'Elevaciones frontales con mancuernas': 0.25, 'Pájaros con mancuernas': 0.22, 'Laterales en polea': 0.18, 'Face pull': 0.6,
  'Pájaros en polea cruzada': 0.18, 'Press de hombro en máquina': 1.1, 'Laterales en máquina': 0.6, 'Reverse fly en máquina': 0.7,
  'Encogimientos con barra': 2.0, 'Encogimientos con mancuernas': 0.8,
  // Bíceps
  'Curl de bíceps con barra': 0.85, 'Curl con barra Z': 0.8, 'Curl predicador con barra Z': 0.7, 'Curl con mancuernas': 0.35,
  'Curl martillo con mancuernas': 0.45, 'Curl inclinado con mancuernas': 0.3, 'Curl concentrado': 0.3, 'Curl predicador con mancuerna': 0.3,
  'Curl Bayesian en polea': 0.3, 'Curl predicador en polea con barra recta': 0.6, 'Curl en polea con barra recta': 0.7,
  'Curl martillo en polea con cuerda': 0.6, 'Curl predicador en máquina': 0.7, 'Curl de bíceps unilateral en máquina': 0.45,
  // Tríceps
  'Extensión de tríceps en polea con barra recta': 0.75, 'Extensión de tríceps en polea con cuerda': 0.6, 'Extensión de tríceps en polea con barra V': 0.75,
  'Extensión de tríceps unilateral en polea': 0.25, 'Extensión de tríceps por encima de la cabeza en polea': 0.6, 'Extensión de tríceps unilateral agarre supino': 0.22,
  'Press francés con barra Z': 0.75, 'Extensión de tríceps por encima de la cabeza con mancuerna': 0.4, 'Patada de tríceps con mancuerna': 0.2,
  'Fondos en máquina': 2.4, 'Extensión de tríceps en máquina': 0.9, 'Fondos entre bancos': 1.5,
  // Antebrazo
  'Curl de muñeca con barra': 0.8, 'Curl invertido con barra': 0.6, 'Paseo del granjero': 0.9,
  // Cuádriceps
  'Sentadilla': 2.25, 'Sentadilla frontal': 1.8, 'Sentadilla con barra baja': 2.4, 'Prensa en máquina': 4.5, 'Hack squat': 3.0,
  'Sentadilla péndulo': 2.2, 'Extensión de cuádriceps en máquina': 1.7, 'Sentadilla belt squat': 2.2, 'Sentadilla en multipower': 2.0,
  'Sentadilla búlgara': 0.6, 'Zancadas con mancuernas': 0.5, 'Sentadilla goblet': 0.6, 'Step-up con mancuernas': 0.5,
  // Femoral
  'Peso muerto rumano': 2.0, 'Buenos días': 1.3, 'Peso muerto rumano con mancuernas': 0.8, 'Femoral en máquina sentado': 1.4,
  'Femoral en máquina tumbado': 0.9, 'Femoral en máquina de pie unilateral': 0.4,
  // Glúteo
  'Hip thrust': 2.75, 'Hip thrust en máquina': 2.5, 'Patada de glúteo en máquina': 1.0, 'Abductores en máquina': 1.5, 'Patada de glúteo en polea': 0.4,
  // Aductores
  'Aductores en máquina': 1.5,
  // Gemelo
  'Gemelo en máquina de pie': 3.2, 'Gemelo en máquina sentado': 1.8, 'Gemelo en prensa': 3.6, 'Gemelo de pie en multipower': 2.0,
  // Core
  'Crunch en polea': 1.0, 'Crunch en máquina': 1.2, 'Pallof press': 0.4,
};

// Ejercicios que no sirven para medir fuerza (tiempo, sin peso…)
export const SKIP = new Set(['Plancha (segundos)', 'Elevaciones de piernas colgado', 'Rueda abdominal', 'Crunch', 'Curl nórdico', 'Swing con kettlebell', 'Cargada de potencia']);

const BY_EQUIPMENT: Record<string, number> = {
  'Barra': 1.2, 'Mancuernas': 0.4, 'Polea': 0.6, 'Máquina': 1.2, 'Multipower': 1.5, 'Barra Z': 0.8, 'Peso corporal': 1.5, 'Kettlebell': 0.5, 'Otro': 1.0,
};

const UPPER = new Set(['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Antebrazo', 'Core']);

export function genderFactor(gender: string | null | undefined, muscle: string) {
  const upper = UPPER.has(muscle);
  if (gender === 'mujer') return upper ? 0.6 : 0.75;
  if (gender === 'hombre') return 1;
  return upper ? 0.8 : 0.875; // «otro» o sin indicar: punto intermedio
}

export type ExerciseBest = { exerciseId: number; name: string; muscle: string; equipment: string; weight: number; reps: number; date?: string };

/** Nivel de una marca: 1 = referencia élite. null si no sirve para medir. */
export function levelFor(b: ExerciseBest, bodyweight: number, gender: string | null | undefined) {
  if (SKIP.has(b.name) || b.muscle === 'Cuerpo completo') return null;
  const bodyweightExercise = b.equipment === 'Peso corporal';
  const load = bodyweightExercise ? bodyweight + b.weight : b.weight;
  if (load <= 0) return null;
  const std = (STANDARDS[b.name] ?? BY_EQUIPMENT[b.equipment] ?? 1) * genderFactor(gender, b.muscle);
  return e1rm(load, b.reps) / bodyweight / std;
}

export const BODY_MUSCLES = ['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Antebrazo', 'Core', 'Cuádriceps', 'Femoral', 'Glúteo', 'Aductores', 'Gemelo'] as const;
export type BodyMuscle = (typeof BODY_MUSCLES)[number];

export type RankOption = { exerciseId: number; name: string; equipment: string; weight: number; reps: number; level: number; rank: Rank; free: boolean; date?: string };
export type MuscleRank = {
  muscle: BodyMuscle; level: number | null; rank: Rank | null;
  best: { exerciseId: number; name: string; weight: number; reps: number; e1rm: number } | null;
  chosen: 'auto' | 'yo'; // la marca que lo representa: elegida por la app o por ti
  options: RankOption[]; // todas tus marcas de ese músculo, de mejor a peor
};

/**
 * Peso libre: barra, mancuernas, barra Z, kettlebell y tu propio cuerpo. Es lo que se puede comparar entre gimnasios.
 * Las máquinas y poleas cambian muchísimo de una marca a otra (65 kg en un contractor no son 65 kg en otro),
 * así que solo representan un músculo si no tienes ninguna marca de peso libre en él, o si tú lo eliges.
 */
export const FREE_WEIGHT = new Set(['Barra', 'Mancuernas', 'Barra Z', 'Kettlebell', 'Peso corporal']);

/** Rango de cada músculo: tu mejor marca de peso libre (o la que elijas tú); sin peso libre, la mejor que haya. */
export function muscleRanks(bests: ExerciseBest[], bodyweight: number, gender: string | null | undefined, picks: Record<string, number> = {}): MuscleRank[] {
  return BODY_MUSCLES.map((muscle) => {
    const options: RankOption[] = [];
    for (const b of bests) {
      if (b.muscle !== muscle) continue;
      const level = levelFor(b, bodyweight, gender);
      if (level != null) options.push({ exerciseId: b.exerciseId, name: b.name, equipment: b.equipment, weight: b.weight, reps: b.reps, level, rank: rankFor(level), free: FREE_WEIGHT.has(b.equipment), date: b.date });
    }
    options.sort((a, b) => b.level - a.level);
    const mine = options.find((o) => o.exerciseId === picks[muscle]);
    const top = mine ?? options.find((o) => o.free) ?? options[0];
    if (!top) return { muscle, level: null, rank: null, best: null, chosen: 'auto', options };
    return {
      muscle, level: top.level, rank: top.rank, chosen: mine ? 'yo' : 'auto', options,
      best: { exerciseId: top.exerciseId, name: top.name, weight: top.weight, reps: top.reps, e1rm: e1rm(top.equipment === 'Peso corporal' ? bodyweight + top.weight : top.weight, top.reps) },
    };
  });
}

/** Rango global: media de los músculos con datos (mínimo 3 para darlo). */
export function overallRank(ranks: MuscleRank[]) {
  const lv = ranks.map((r) => r.level).filter((l): l is number => l != null);
  if (lv.length < 3) return null;
  const avg = lv.reduce((a, b) => a + Math.min(b, 1.5), 0) / lv.length;
  return { level: avg, rank: rankFor(avg) };
}
