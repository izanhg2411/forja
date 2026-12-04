import { describe, expect, it } from 'vitest';
import { e1rm } from '@/lib/calc';
import type { Goal } from '@/lib/goals';
import { computeReview } from '@/lib/review';

// Miles de entrenamientos al azar (pesos, repeticiones, rangos, con y sin rutina, con récords o no):
// la valoración no puede contradecirse en ningún caso.
let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const RANGES = [{ low: 3, high: 5 }, { low: 5, high: 8 }, { low: 6, high: 10 }, { low: 8, high: 12 }, { low: 12, high: 15 }];

function scenario() {
  const n = 1 + Math.floor(rnd() * 5);
  const plan: Goal[] = [], done = [], previousBest = new Map(), allTimeTop = new Map(), orderFatigue = new Map();
  const withPlan = rnd() < 0.7;
  for (let id = 1; id <= n; id++) {
    const base = pick([2.5, 10, 20, 36, 60, 80, 140]);
    const range = pick(RANGES);
    const sets: [number, number][] = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => [Math.max(0, base + pick([-5, -2.5, 0, 0, 2.5, 5])), 1 + Math.floor(rnd() * 15)]);
    const prevW = base + pick([-5, -2.5, 0, 2.5]), prevR = 1 + Math.floor(rnd() * 12);
    if (rnd() < 0.85) previousBest.set(id, { e1rm: e1rm(prevW, prevR), topWeight: prevW });
    if (rnd() < 0.85) allTimeTop.set(id, Math.max(prevW, base + pick([-2.5, 0, 2.5, 5])));
    done.push({ exerciseId: id, name: `Ej${id}`, muscle: pick(['Pecho', 'Espalda', 'Hombro']), sets, records: rnd() < 0.15 ? 1 : 0 });
    if (rnd() < 0.6) orderFatigue.set(id, { today: Math.floor(rnd() * 8) / 2, last: Math.floor(rnd() * 8) / 2 });
    if (withPlan) plan.push({ exerciseId: id, name: `Ej${id}`, equipment: 'Barra', sets: 3, reps: `${range.low}-${range.high}`, range,
      suggestion: rnd() < 0.8 ? { weight: base + pick([0, 2.5]), reps: range.low + Math.floor(rnd() * 3), reason: 'repetir', last: null } : null, lastBestE1rm: null });
  }
  return { plan: withPlan ? plan : null, done, previousBest, allTimeTop, orderFatigue, averageSets: rnd() < 0.5 ? 10 + Math.floor(rnd() * 10) : null };
}

describe('la valoración no se contradice (5000 entrenamientos al azar)', () => {
  it('nunca critica un ejercicio en el que has mejorado ni se sale de 1–10', () => {
    for (let i = 0; i < 5000; i++) {
      const s = scenario();
      const r = computeReview(s);
      expect(r.score).toBeGreaterThanOrEqual(1); expect(r.score).toBeLessThanOrEqual(10);
      for (const d of s.done) {
        const top = Math.max(...d.sets.map(([w]) => w));
        const before = s.allTimeTop.get(d.exerciseId) ?? 0;
        const isWeightPR = before > 0 && top > before;
        const praised = r.good.some((g) => g.includes(`${d.name}:`) || g.includes(`en ${d.name}`) || (d.records > 0 && g.includes(d.name)));
        const blamedWeak = r.missing.some((m) => m.includes(d.name) && /rendido menos|ninguna serie llegó|menos que la última vez/i.test(m));
        if (isWeightPR || d.records > 0) expect(blamedWeak, JSON.stringify({ d, r })).toBe(false);
        if (praised) expect(blamedWeak, JSON.stringify({ d, r })).toBe(false);
        // si alguna serie entra en el rango, nunca dice que el peso era demasiado
        const g = s.plan?.find((x) => x.exerciseId === d.exerciseId);
        if (g?.range && d.sets.some(([, reps]) => reps >= g.range!.low)) expect(r.missing.some((m) => m.includes(d.name) && /ninguna serie/i.test(m))).toBe(false);
      }
    }
  });

  it('llegar más cansado a un ejercicio (por el orden) nunca baja la nota', () => {
    for (let i = 0; i < 3000; i++) {
      const s = scenario();
      const id = s.done[0].exerciseId, f = s.orderFatigue.get(id) ?? { today: 0, last: 0 };
      const more = { ...s, orderFatigue: new Map([...s.orderFatigue, [id, { ...f, today: f.today + 1 + Math.floor(rnd() * 3) }]]) };
      expect(computeReview(more).score, JSON.stringify(s)).toBeGreaterThanOrEqual(computeReview(s).score);
    }
  });

  it('añadir una serie mejor que todas nunca baja la nota', () => {
    for (let i = 0; i < 3000; i++) {
      const s = scenario();
      const before = computeReview(s).score;
      const d = s.done[0];
      const [w, reps] = d.sets.reduce((a, b) => (e1rm(b[0], b[1]) > e1rm(a[0], a[1]) ? b : a));
      const more = { ...s, done: [{ ...d, sets: [...d.sets, [w + 2.5, reps] as [number, number]] }, ...s.done.slice(1)] };
      expect(computeReview(more).score, JSON.stringify(s)).toBeGreaterThanOrEqual(before);
    }
  });
});
