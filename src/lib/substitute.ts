/**
 * Sustituciones: si un ejercicio del plan no se ha hecho y sí se ha hecho otro que no estaba en el plan
 * y trabaja el mismo músculo (p. ej. contractor en vez de peck deck), cuenta como su sustituto.
 * Sin base de datos: se usa igual en el servidor (nota) y en el navegador (plan del entrenamiento).
 */
export function findSubstitutes(
  plan: { exerciseId: number; muscle: string }[],
  done: { exerciseId: number; muscle: string; sets: number }[],
): Map<number, number> {
  const planned = new Set(plan.map((p) => p.exerciseId));
  const doneIds = new Set(done.filter((d) => d.sets > 0).map((d) => d.exerciseId));
  const used = new Set<number>();
  const out = new Map<number, number>();
  for (const p of plan) {
    if (doneIds.has(p.exerciseId)) continue;
    const sub = done.find((d) => d.sets > 0 && !planned.has(d.exerciseId) && !used.has(d.exerciseId) && d.muscle === p.muscle);
    if (sub) { out.set(p.exerciseId, sub.exerciseId); used.add(sub.exerciseId); }
  }
  return out;
}
