import type { RoutineTemplate } from './routine';

/** Rutina de Izan (dueño de la app). Se carga en su cuenta una sola vez, si aún no tiene rutina. */
export const OWNER_ROUTINE: RoutineTemplate = [
  { weekday: 2, title: 'Pecho y tríceps', exercises: [
    'Press banca', 'Press inclinado con mancuernas', 'Extensión de tríceps en polea con barra recta',
    'Extensión de tríceps unilateral en polea', 'Peck deck en máquina',
  ] },
  { weekday: 3, title: 'Espalda y bíceps', exercises: [
    'Jalón al pecho con agarre cerrado', 'Remo en T', 'Remo Gironda con agarre cerrado',
    'Curl Bayesian en polea', 'Curl predicador en polea con barra recta', 'Curl martillo con mancuernas',
  ] },
  { weekday: 5, title: 'Pecho y hombro', exercises: [
    'Press inclinado con mancuernas', 'Press banca', 'Press militar con mancuernas',
    'Laterales en polea', 'Peck deck en máquina', 'Reverse fly en máquina',
  ] },
  { weekday: 6, title: 'Pierna completa', exercises: [
    'Aductores en máquina', 'Femoral en máquina sentado', 'Prensa en máquina',
    'Hack squat', 'Gemelo en máquina de pie', 'Extensión de cuádriceps en máquina',
  ] },
  { weekday: 7, title: 'Espalda y bíceps', exercises: [
    'Jalón al pecho con agarre cerrado', 'Remo en T', 'Remo Gironda con agarre cerrado',
    'Curl Bayesian en polea', 'Curl predicador en polea con barra recta', 'Curl martillo con mancuernas',
  ] },
];

/** Rutina de la cuenta demo (lunes, miércoles y viernes). */
export const DEMO_ROUTINE: RoutineTemplate = [
  { weekday: 1, title: 'Pierna', exercises: [
    { name: 'Sentadilla', sets: 3, reps: '5' }, { name: 'Peso muerto rumano', sets: 3, reps: '8' },
    { name: 'Zancadas con mancuernas', sets: 2, reps: '10' }, { name: 'Plancha (segundos)', sets: 2, reps: '45 s' },
  ] },
  { weekday: 3, title: 'Empuje', exercises: [
    { name: 'Press banca', sets: 3, reps: '5' }, { name: 'Press militar', sets: 3, reps: '6' },
    { name: 'Fondos en paralelas', sets: 3, reps: '8-10' }, { name: 'Elevaciones laterales con mancuernas', sets: 3, reps: '12' },
  ] },
  { weekday: 5, title: 'Tirón', exercises: [
    { name: 'Peso muerto', sets: 2, reps: '5' }, { name: 'Dominadas pronas', sets: 3, reps: '6-8' },
    { name: 'Remo con barra', sets: 3, reps: '8' }, { name: 'Curl de bíceps con barra', sets: 2, reps: '10' },
  ] },
];
