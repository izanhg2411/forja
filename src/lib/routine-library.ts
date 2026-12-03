import type { RoutineTemplate } from './routine';

export type Goal = 'musculo' | 'fuerza' | 'grasa' | 'gluteo';
export type Level = 'principiante' | 'intermedio' | 'avanzado';
export type LibraryRoutine = { slug: string; name: string; goal: Goal; level: Level; description: string; days: RoutineTemplate };

export const GOALS: Record<Goal, string> = { musculo: 'Ganar músculo', fuerza: 'Ganar fuerza', grasa: 'Perder grasa', gluteo: 'Glúteo y pierna' };
export const LEVELS: Record<Level, string> = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };

type X = { name: string; sets?: number; reps?: string };
const x = (name: string, sets = 3, reps = '8-12'): X => ({ name, sets, reps });

// Bloques que se repiten en varias rutinas
const FULL_A = [x('Sentadilla goblet', 3, '10-12'), x('Press banca con mancuernas', 3, '8-12'), x('Jalón al pecho con agarre neutro', 3, '10-12'), x('Peso muerto rumano con mancuernas', 3, '10-12'), x('Elevaciones laterales con mancuernas', 2, '12-15'), x('Plancha (segundos)', 2, '30-45 s')];
const FULL_B = [x('Prensa en máquina', 3, '10-12'), x('Press de hombro en máquina', 3, '10-12'), x('Remo en máquina', 3, '10-12'), x('Femoral en máquina sentado', 3, '10-12'), x('Curl con mancuernas', 2, '10-12'), x('Extensión de tríceps en polea con cuerda', 2, '10-12')];
const FULL_C = [x('Zancadas con mancuernas', 3, '10 por pierna'), x('Press inclinado con mancuernas', 3, '8-12'), x('Remo con mancuerna a una mano', 3, '10-12'), x('Hip thrust', 3, '10-12'), x('Face pull', 2, '12-15'), x('Crunch en polea', 2, '12-15')];

const UPPER = [x('Press banca', 4, '6-8'), x('Remo con barra', 4, '6-8'), x('Press militar con mancuernas', 3, '8-10'), x('Jalón al pecho con agarre abierto', 3, '8-12'), x('Curl con barra Z', 3, '10-12'), x('Extensión de tríceps en polea con cuerda', 3, '10-12')];
const UPPER_2 = [x('Press inclinado con mancuernas', 4, '8-10'), x('Remo Gironda con agarre cerrado', 4, '8-12'), x('Laterales en polea', 3, '12-15'), x('Dominadas supinas', 3, '6-10'), x('Curl martillo con mancuernas', 3, '10-12'), x('Press francés con barra Z', 3, '8-12')];
const LOWER = [x('Sentadilla', 4, '6-8'), x('Peso muerto rumano', 3, '8-10'), x('Prensa en máquina', 3, '10-12'), x('Femoral en máquina tumbado', 3, '10-12'), x('Gemelo en máquina de pie', 4, '10-15')];
const LOWER_2 = [x('Hack squat', 4, '8-10'), x('Hip thrust', 3, '8-12'), x('Extensión de cuádriceps en máquina', 3, '12-15'), x('Femoral en máquina sentado', 3, '10-12'), x('Gemelo en máquina sentado', 4, '12-15')];

const PUSH = [x('Press banca', 4, '6-10'), x('Press inclinado con mancuernas', 3, '8-12'), x('Press militar con mancuernas', 3, '8-10'), x('Laterales en polea', 3, '12-15'), x('Extensión de tríceps en polea con barra recta', 3, '10-12'), x('Extensión de tríceps por encima de la cabeza en polea', 2, '12-15')];
const PULL = [x('Dominadas pronas', 3, '6-10'), x('Remo con barra', 3, '8-10'), x('Jalón al pecho con agarre neutro', 3, '10-12'), x('Face pull', 3, '12-15'), x('Curl con barra Z', 3, '8-12'), x('Curl Bayesian en polea', 2, '10-12')];
const LEGS = [x('Sentadilla', 4, '6-10'), x('Peso muerto rumano', 3, '8-10'), x('Prensa en máquina', 3, '10-12'), x('Femoral en máquina sentado', 3, '10-12'), x('Extensión de cuádriceps en máquina', 2, '12-15'), x('Gemelo en máquina de pie', 4, '10-15')];
const PUSH_2 = [x('Press inclinado en multipower', 4, '8-10'), x('Press de pecho en máquina', 3, '10-12'), x('Press de hombro en máquina', 3, '8-12'), x('Elevaciones laterales con mancuernas', 4, '12-15'), x('Fondos en máquina', 3, '10-12'), x('Extensión de tríceps en polea con cuerda', 2, '12-15')];
const PULL_2 = [x('Jalón al pecho con agarre supino', 4, '8-12'), x('Remo en T con soporte de pecho', 3, '8-12'), x('Remo en polea unilateral', 3, '10-12'), x('Reverse fly en máquina', 3, '12-15'), x('Curl inclinado con mancuernas', 3, '10-12'), x('Curl martillo con mancuernas', 2, '10-12')];
const LEGS_2 = [x('Hack squat', 4, '8-10'), x('Hip thrust', 3, '8-12'), x('Sentadilla búlgara', 3, '8-10 por pierna'), x('Femoral en máquina tumbado', 3, '10-12'), x('Aductores en máquina', 2, '12-15'), x('Gemelo en máquina sentado', 4, '12-15')];

export const LIBRARY: LibraryRoutine[] = [
  { slug: 'full-body-2', name: 'Cuerpo completo 2 días', goal: 'musculo', level: 'principiante',
    description: 'Para quien tiene poco tiempo: dos sesiones de todo el cuerpo con máquinas y mancuernas. Fácil de aprender y suficiente para empezar a ganar músculo.',
    days: [{ weekday: 2, title: 'Cuerpo completo A', exercises: FULL_A }, { weekday: 5, title: 'Cuerpo completo B', exercises: FULL_B }] },
  { slug: 'full-body-3', name: 'Cuerpo completo 3 días', goal: 'musculo', level: 'principiante',
    description: 'La mejor para empezar: tres sesiones de todo el cuerpo (lunes, miércoles y viernes). Cada músculo se entrena 3 veces por semana con poco volumen por sesión.',
    days: [{ weekday: 1, title: 'Cuerpo completo A', exercises: FULL_A }, { weekday: 3, title: 'Cuerpo completo B', exercises: FULL_B }, { weekday: 5, title: 'Cuerpo completo C', exercises: FULL_C }] },
  { slug: 'maquinas-3', name: 'Solo máquinas 3 días', goal: 'musculo', level: 'principiante',
    description: 'Todo con máquinas y poleas: más seguro y sin tener que aprender la técnica de la barra. Ideal los primeros meses.',
    days: [
      { weekday: 1, title: 'Torso', exercises: [x('Press de pecho en máquina'), x('Jalón en máquina'), x('Press de hombro en máquina'), x('Remo en máquina'), x('Curl predicador en máquina', 2), x('Extensión de tríceps en máquina', 2)] },
      { weekday: 3, title: 'Pierna', exercises: [x('Prensa en máquina'), x('Extensión de cuádriceps en máquina'), x('Femoral en máquina sentado'), x('Hip thrust en máquina'), x('Gemelo en máquina sentado', 3, '12-15'), x('Crunch en máquina', 2, '12-15')] },
      { weekday: 5, title: 'Cuerpo completo', exercises: [x('Press inclinado en máquina'), x('Remo en máquina unilateral'), x('Laterales en máquina', 3, '12-15'), x('Prensa en máquina'), x('Femoral en máquina tumbado'), x('Reverse fly en máquina', 2, '12-15')] },
    ] },
  { slug: 'fuerza-5x5', name: 'Fuerza 5×5', goal: 'fuerza', level: 'principiante',
    description: 'Los básicos con barra, pocas repeticiones y subir peso cada semana. Alterna A y B en lunes, miércoles y viernes.',
    days: [
      { weekday: 1, title: 'Fuerza A', exercises: [x('Sentadilla', 5, '5'), x('Press banca', 5, '5'), x('Remo con barra', 5, '5')] },
      { weekday: 3, title: 'Fuerza B', exercises: [x('Sentadilla', 5, '5'), x('Press militar', 5, '5'), x('Peso muerto', 1, '5')] },
      { weekday: 5, title: 'Fuerza A', exercises: [x('Sentadilla', 5, '5'), x('Press banca', 5, '5'), x('Remo con barra', 5, '5')] },
    ] },
  { slug: 'torso-pierna-4', name: 'Torso / Pierna 4 días', goal: 'musculo', level: 'intermedio',
    description: 'Torso y pierna dos veces por semana. Equilibrio perfecto entre volumen y descanso: la más recomendada cuando ya llevas unos meses.',
    days: [{ weekday: 1, title: 'Torso', exercises: UPPER }, { weekday: 2, title: 'Pierna', exercises: LOWER }, { weekday: 4, title: 'Torso', exercises: UPPER_2 }, { weekday: 5, title: 'Pierna', exercises: LOWER_2 }] },
  { slug: 'phul-4', name: 'Fuerza + Hipertrofia (PHUL) 4 días', goal: 'fuerza', level: 'intermedio',
    description: 'Dos días pesados (pocas repeticiones) y dos de volumen. Para ganar fuerza sin dejar de ganar músculo.',
    days: [
      { weekday: 1, title: 'Torso fuerza', exercises: [x('Press banca', 4, '3-5'), x('Remo con barra', 4, '3-5'), x('Press militar', 3, '5-6'), x('Dominadas pronas', 3, '5-8'), x('Curl de bíceps con barra', 2, '6-8'), x('Press francés con barra Z', 2, '6-8')] },
      { weekday: 2, title: 'Pierna fuerza', exercises: [x('Sentadilla', 4, '3-5'), x('Peso muerto', 3, '3-5'), x('Prensa en máquina', 3, '8-10'), x('Femoral en máquina tumbado', 3, '6-8'), x('Gemelo en máquina de pie', 4, '6-10')] },
      { weekday: 4, title: 'Torso volumen', exercises: UPPER_2 },
      { weekday: 5, title: 'Pierna volumen', exercises: LOWER_2 },
    ] },
  { slug: 'ppl-3', name: 'Empuje / Tirón / Pierna 3 días', goal: 'musculo', level: 'intermedio',
    description: 'El clásico PPL una vez por semana: empuje (pecho, hombro, tríceps), tirón (espalda, bíceps) y pierna.',
    days: [{ weekday: 1, title: 'Empuje', exercises: PUSH }, { weekday: 3, title: 'Tirón', exercises: PULL }, { weekday: 5, title: 'Pierna', exercises: LEGS }] },
  { slug: 'ppl-6', name: 'Empuje / Tirón / Pierna 6 días', goal: 'musculo', level: 'avanzado',
    description: 'PPL dos veces por semana con dos variantes de cada día. Mucho volumen: solo si descansas y comes bien.',
    days: [{ weekday: 1, title: 'Empuje', exercises: PUSH }, { weekday: 2, title: 'Tirón', exercises: PULL }, { weekday: 3, title: 'Pierna', exercises: LEGS },
      { weekday: 4, title: 'Empuje', exercises: PUSH_2 }, { weekday: 5, title: 'Tirón', exercises: PULL_2 }, { weekday: 6, title: 'Pierna', exercises: LEGS_2 }] },
  { slug: 'hibrida-5', name: 'Torso / Pierna + PPL 5 días', goal: 'musculo', level: 'avanzado',
    description: 'Torso y pierna al principio de la semana y empuje, tirón y pierna después: cada músculo dos veces con 5 días.',
    days: [{ weekday: 1, title: 'Torso', exercises: UPPER }, { weekday: 2, title: 'Pierna', exercises: LOWER }, { weekday: 4, title: 'Empuje', exercises: PUSH_2 }, { weekday: 5, title: 'Tirón', exercises: PULL_2 }, { weekday: 6, title: 'Pierna', exercises: LEGS_2 }] },
  { slug: 'weider-5', name: 'Un músculo por día (Weider) 5 días', goal: 'musculo', level: 'intermedio',
    description: 'La rutina de gimnasio de toda la vida: pecho, espalda, pierna, hombro y brazos, cada uno en su día con mucho volumen.',
    days: [
      { weekday: 1, title: 'Pecho', exercises: [x('Press banca', 4, '6-10'), x('Press inclinado con mancuernas', 4, '8-12'), x('Press de pecho en máquina', 3, '10-12'), x('Cruces en polea a media altura', 3, '12-15'), x('Peck deck en máquina', 3, '12-15')] },
      { weekday: 2, title: 'Espalda', exercises: [x('Dominadas pronas', 4, '6-10'), x('Remo con barra', 4, '8-10'), x('Jalón al pecho con agarre cerrado', 3, '10-12'), x('Remo en polea unilateral', 3, '10-12'), x('Pullover en polea alta con cuerda', 3, '12-15')] },
      { weekday: 3, title: 'Pierna', exercises: LEGS },
      { weekday: 4, title: 'Hombro', exercises: [x('Press militar con mancuernas', 4, '8-10'), x('Elevaciones laterales con mancuernas', 4, '12-15'), x('Laterales en polea', 3, '12-15'), x('Reverse fly en máquina', 3, '12-15'), x('Encogimientos con mancuernas', 3, '10-12')] },
      { weekday: 5, title: 'Brazos', exercises: [x('Curl con barra Z', 4, '8-10'), x('Press francés con barra Z', 4, '8-10'), x('Curl inclinado con mancuernas', 3, '10-12'), x('Extensión de tríceps en polea con cuerda', 3, '10-12'), x('Curl martillo con mancuernas', 3, '10-12'), x('Extensión de tríceps por encima de la cabeza en polea', 3, '12-15')] },
    ] },
  { slug: 'gluteo-4', name: 'Glúteo y pierna 4 días', goal: 'gluteo', level: 'intermedio',
    description: 'Dos días de glúteo y pierna y dos de torso más ligeros. Para quien quiere priorizar glúteo sin descuidar el resto.',
    days: [
      { weekday: 1, title: 'Glúteo', exercises: [x('Hip thrust', 4, '8-12'), x('Sentadilla búlgara', 3, '8-10 por pierna'), x('Peso muerto rumano', 3, '8-10'), x('Abductores en máquina', 3, '15-20'), x('Patada de glúteo en polea', 3, '12-15')] },
      { weekday: 2, title: 'Torso', exercises: [x('Jalón al pecho con agarre neutro'), x('Press inclinado con mancuernas'), x('Remo en máquina'), x('Elevaciones laterales con mancuernas', 3, '12-15'), x('Extensión de tríceps en polea con cuerda', 2), x('Curl con mancuernas', 2)] },
      { weekday: 4, title: 'Pierna', exercises: [x('Sentadilla', 4, '6-10'), x('Prensa en máquina', 3, '10-12'), x('Femoral en máquina tumbado', 3, '10-12'), x('Hip thrust en máquina', 3, '10-12'), x('Aductores en máquina', 3, '12-15'), x('Gemelo en máquina de pie', 3, '12-15')] },
      { weekday: 5, title: 'Glúteo y torso', exercises: [x('Hip thrust', 3, '10-12'), x('Patada de glúteo en máquina', 3, '12-15'), x('Remo Gironda con agarre cerrado'), x('Press de hombro en máquina'), x('Abductores en máquina', 3, '15-20')] },
    ] },
  { slug: 'quemar-3', name: 'Quemar grasa 3 días', goal: 'grasa', level: 'principiante',
    description: 'Cuerpo completo con más repeticiones y descansos cortos (45-60 s) para gastar más calorías sin perder músculo. Combínala con caminar y dieta.',
    days: [
      { weekday: 1, title: 'Circuito A', exercises: [x('Sentadilla goblet', 3, '15'), x('Flexiones', 3, '10-15'), x('Remo con mancuerna a una mano', 3, '12-15'), x('Swing con kettlebell', 3, '15-20'), x('Plancha (segundos)', 3, '30-45 s')] },
      { weekday: 3, title: 'Circuito B', exercises: [x('Prensa en máquina', 3, '15'), x('Press de hombro en máquina', 3, '12-15'), x('Jalón al pecho con agarre neutro', 3, '12-15'), x('Step-up con mancuernas', 3, '12 por pierna'), x('Crunch en polea', 3, '15')] },
      { weekday: 5, title: 'Circuito C', exercises: [x('Zancadas con mancuernas', 3, '12 por pierna'), x('Press banca con mancuernas', 3, '12-15'), x('Remo en máquina', 3, '12-15'), x('Peso muerto rumano con mancuernas', 3, '12-15'), x('Elevaciones de piernas colgado', 3, '10-15')] },
    ] },
  { slug: 'definicion-4', name: 'Definición 4 días', goal: 'grasa', level: 'intermedio',
    description: 'Torso / pierna con pesos pesados para mantener la fuerza en déficit, más superseries al final para gastar más.',
    days: [{ weekday: 1, title: 'Torso', exercises: [...UPPER, x('Crunch en polea', 3, '15')] }, { weekday: 2, title: 'Pierna', exercises: [...LOWER, x('Swing con kettlebell', 3, '20')] },
      { weekday: 4, title: 'Torso', exercises: [...UPPER_2, x('Rueda abdominal', 3, '10')] }, { weekday: 5, title: 'Pierna', exercises: [...LOWER_2, x('Swing con kettlebell', 3, '20')] }] },
];

export const librarySlug = (slug: string) => LIBRARY.find((r) => r.slug === slug) ?? null;

/** Nivel orientativo: pocos entrenos o rango bajo → principiante; rango alto → avanzado. */
export function suggestedLevel(workouts: number, overallLevel: number | null): Level {
  if (workouts < 20 || (overallLevel ?? 0) < 0.4) return 'principiante';
  return (overallLevel ?? 0) >= 0.85 && workouts >= 80 ? 'avanzado' : 'intermedio';
}
