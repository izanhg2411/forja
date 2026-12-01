import { createHash } from 'node:crypto';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { exercises, routineItems, routineDays, routines, sets, users, workouts } from '@/db/schema';
import { finishWorkout } from './review';
import { applyTemplate } from './routine';
import { OWNER_ROUTINE } from './templates';

// Hash SHA-256 del correo del dueño de la app (no se guarda el correo en el código, que es público).
// Se puede cambiar con la variable de entorno ADMIN_EMAIL.
const OWNER_EMAIL_SHA256 = '04ec7b6aed45807af2e62bc06c583f820fca67c0be32f75a360648ef4d8d9dc4';

const sha = (s: string) => createHash('sha256').update(s.trim().toLowerCase()).digest('hex');

export function isOwnerEmail(email: string) {
  const env = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return env ? email.trim().toLowerCase() === env : sha(email) === OWNER_EMAIL_SHA256;
}

/**
 * Se ejecuta en cada despliegue: marca como admin la cuenta del dueño (si ya existe)
 * y, la primera vez, le carga su rutina. No toca nada si la cuenta aún no existe.
 */
export async function setupOwner(db: DB) {
  const all = await db.select({ id: users.id, email: users.email, isAdmin: users.isAdmin }).from(users).where(eq(users.isDemo, false));
  const owner = all.find((u) => isOwnerEmail(u.email));
  if (!owner) return 'sin cuenta del dueño todavía';
  if (!owner.isAdmin) await db.update(users).set({ isAdmin: true }).where(eq(users.id, owner.id));
  const [{ n }] = await db.select({ n: sql<number>`count(${routineItems.id})::int` }).from(routines)
    .leftJoin(routineDays, eq(routineDays.routineId, routines.id)).leftJoin(routineItems, eq(routineItems.dayId, routineDays.id))
    .where(eq(routines.userId, owner.id));
  if (!Number(n)) { await applyTemplate(db, owner.id, OWNER_ROUTINE); return 'admin y rutina cargados'; }
  return 'admin al día';
}

/**
 * Arreglos puntuales en la cuenta del dueño, pedidos por él. Idempotentes: si ya están hechos, no tocan nada.
 * 1-dic-2026: hizo 3 × 8 con 65 kg en el contractor (en lugar del peck deck) y no pudo apuntarlo.
 */
const OWNER_FIXES = [
  { date: '2026-12-01', exercise: 'Contractor en máquina', sets: [[65, 8], [65, 8], [65, 8]] as [number, number][] },
];

export async function applyOwnerFixes(db: DB) {
  const all = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.isDemo, false));
  const owner = all.find((u) => isOwnerEmail(u.email));
  if (!owner) return 'sin cuenta del dueño';
  const log: string[] = [];
  for (const fix of OWNER_FIXES) {
    const [ex] = await db.select({ id: exercises.id }).from(exercises).where(and(eq(exercises.name, fix.exercise), isNull(exercises.userId))).limit(1);
    if (!ex) { log.push(`${fix.date}: falta el ejercicio`); continue; }
    // su entrenamiento de ese día con más series
    const ws = await db.select({ id: workouts.id, n: sql<number>`count(${sets.id})::int` }).from(workouts).leftJoin(sets, eq(sets.workoutId, workouts.id))
      .where(and(eq(workouts.userId, owner.id), eq(workouts.date, fix.date))).groupBy(workouts.id).orderBy(desc(sql`count(${sets.id})`)).limit(1);
    if (!ws.length) { log.push(`${fix.date}: no hay entrenamiento ese día`); continue; }
    const [has] = await db.select({ id: sets.id }).from(sets).where(and(eq(sets.workoutId, ws[0].id), eq(sets.exerciseId, ex.id))).limit(1);
    if (has) { log.push(`${fix.date}: ya estaba`); continue; }
    const base = Date.now();
    await db.insert(sets).values(fix.sets.map(([w, r], i) => ({ workoutId: ws[0].id, exerciseId: ex.id, weight: w, reps: r, createdAt: new Date(base + i * 1000) })));
    const review = await finishWorkout(db, owner.id, ws[0].id);
    log.push(`${fix.date}: añadidas ${fix.sets.length} series, nota ${review.score}`);
  }
  return log.join('; ');
}
