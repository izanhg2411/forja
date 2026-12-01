import { z } from 'zod';
import { MUSCLES } from '@/db/schema';

const email = z.string().trim().toLowerCase().email('Escribe un correo válido').max(200);

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre necesita al menos 2 letras').max(60),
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
});

/** Primer mensaje de error legible de una validación de Zod. */
export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? 'Datos no válidos';
}
