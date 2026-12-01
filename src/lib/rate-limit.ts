// Límite sencillo en memoria (por instancia). Suficiente para frenar fuerza bruta básica.
const hits = new Map<string, number[]>();

export function tooManyAttempts(key: string, max = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > max;
}
