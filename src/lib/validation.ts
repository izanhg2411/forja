import { z } from 'zod';
import { EQUIPMENT, MUSCLES } from '@/db/schema';

const email = z.string().trim().toLowerCase().email('Escribe un correo válido').max(200);

/** @usuario: 3 a 20 caracteres, letras sin tildes, números, punto y guion bajo. Se guarda en minúsculas. */
export const username = z.string().trim().transform((u) => u.replace(/^@/, '').toLowerCase())
  .pipe(z.string().min(3, 'El nombre de usuario necesita al menos 3 caracteres').max(20, 'El nombre de usuario puede tener como mucho 20 caracteres')
    .regex(/^[a-z0-9._]+$/, 'En el nombre de usuario solo valen letras sin tildes, números, punto y guion bajo')
    .refine((u) => !/^\.|\.$|\.\./.test(u), 'El nombre de usuario no puede empezar ni acabar en punto'));

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre necesita al menos 2 letras').max(60),
  username,
  email,
  password: z.string().min(8, 'La contraseña necesita al menos 8 caracteres').max(200),
});

export const loginSchema = z.object({ email, password: z.string().min(1, 'Escribe tu contraseña').max(200) });

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida');

export const workoutCreateSchema = z.object({
  date: isoDate,
  title: z.string().trim().max(80).optional().default(''),
});

export const workoutUpdateSchema = z.object({
  date: isoDate.optional(),
  title: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const setCreateSchema = z.object({
  exerciseId: z.coerce.number().int().positive('Elige un ejercicio'),
  weight: z.coerce.number().min(0, 'El peso no puede ser negativo').max(1000, 'Peso demasiado alto'),
  reps: z.coerce.number().int('Las repeticiones son un número entero').min(1, 'Al menos 1 repetición').max(500),
  rpe: z.union([z.coerce.number().min(1).max(10), z.literal(''), z.null()]).optional().transform((v) => (v === '' || v == null ? null : v)),
});

export const exerciseCreateSchema = z.object({
  name: z.string().trim().min(2, 'El nombre necesita al menos 2 letras').max(60),
  muscle: z.enum(MUSCLES, { message: 'Elige un grupo muscular' }),
  equipment: z.enum(EQUIPMENT, { message: 'Elige el material' }).optional().default('Otro'),
});

const reps = z.string().trim().min(1, 'Indica las repeticiones (p. ej. 8-12)').max(20, 'Demasiado largo');
const plannedSets = z.coerce.number().int('Las series son un número entero').min(1, 'Al menos 1 serie').max(20, 'Máximo 20 series');

export const routineDaySchema = z.object({ title: z.string().trim().max(60) });
export const routineItemCreateSchema = z.object({
  exerciseId: z.coerce.number().int().positive('Elige un ejercicio'),
  sets: plannedSets.optional().default(3),
  reps: reps.optional().default('8-12'),
});
export const routineItemUpdateSchema = z.object({
  sets: plannedSets.optional(),
  reps: reps.optional(),
  move: z.enum(['up', 'down']).optional(),
});
export const routineCopySchema = z.object({ from: z.coerce.number().int().min(1).max(7) });
export const routineStartSchema = z.object({ date: isoDate });

/** Primer mensaje de error legible de una validación de Zod. */
export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? 'Datos no válidos';
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

export const weightSchema = z.object({
  date: isoDate.refine((d) => d <= today(), 'La fecha no puede ser futura'),
  weightKg: z.coerce.number().min(25, 'Peso demasiado bajo').max(350, 'Peso demasiado alto'),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'El nombre necesita al menos 2 letras').max(60).optional(),
  username: username.optional(),
  gender: z.enum(['hombre', 'mujer', 'otro']).nullable().optional(),
  birthDate: isoDate.nullable().optional().refine((d) => {
    if (!d) return true;
    const y = Number(d.slice(0, 4)), now = Number(today().slice(0, 4));
    return d <= today() && now - y >= 13 && now - y <= 100;
  }, 'Fecha de nacimiento no válida (de 13 a 100 años)'),
  heightCm: z.coerce.number().int('La altura en centímetros, sin decimales').min(120, 'Altura demasiado baja').max(230, 'Altura demasiado alta').nullable().optional(),
  isPrivate: z.boolean().optional(),
  showBodyStats: z.boolean().optional(),
  avatar: z.string().max(800_000, 'Foto demasiado grande').regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'Foto no válida').nullable().optional(),
  instagram: z.string().trim().max(31).regex(/^@?[A-Za-z0-9._]*$/, 'Usuario de Instagram no válido').nullable().optional().transform((v) => (v == null ? v : v.replace(/^@/, '') || null)),
  tiktok: z.string().trim().max(31).regex(/^@?[A-Za-z0-9._]*$/, 'Usuario de TikTok no válido').nullable().optional().transform((v) => (v == null ? v : v.replace(/^@/, '') || null)),
  gym: z.string().trim().max(60, 'Nombre de gimnasio demasiado largo').nullable().optional().transform((g) => (g ? g.replace(/\s+/g, ' ') : g === undefined ? undefined : null)),
});

export const onboardingSchema = profileSchema.extend({
  gender: z.enum(['hombre', 'mujer', 'otro'], { message: 'Elige una opción' }),
  birthDate: isoDate,
  heightCm: z.coerce.number().int('La altura en centímetros, sin decimales').min(120, 'Altura demasiado baja').max(230, 'Altura demasiado alta'),
  weightKg: z.coerce.number().min(25, 'Peso demasiado bajo').max(350, 'Peso demasiado alto'),
  isPrivate: z.boolean(),
});

export const prGoalSchema = z.object({
  exerciseId: z.coerce.number().int().positive('Elige un ejercicio'),
  weight: z.coerce.number().positive('Pon el peso').max(1000, 'Peso demasiado alto'),
  reps: z.coerce.number().int('Repeticiones sin decimales').min(1, 'Al menos 1 repetición').max(30, 'Demasiadas repeticiones'),
  date: isoDate.nullable().optional(),
  after: isoDate.nullable().optional(),
});
