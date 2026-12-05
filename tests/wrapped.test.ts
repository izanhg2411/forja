import { describe, expect, it } from 'vitest';
import { buildWrapped, equivalence, parsePeriod, type WSet } from '@/lib/wrapped';

let id = 0;
const s = (date: string, workoutId: number, exercise: string, weight: number, reps: number, muscle = 'Pecho'): WSet => ({ id: ++id, date, workoutId, exercise, muscle, weight, reps });

describe('wrapped', () => {
  it('periodos', () => {
    expect(parsePeriod('2026')).toMatchObject({ from: '2026-01-01', to: '2026-12-31', kind: 'year' });
    expect(parsePeriod('2026-02')).toMatchObject({ from: '2026-02-01', to: '2026-02-28', label: 'febrero 2026' });
    expect(parsePeriod('2026-13')).toBeNull();
  });
  it('equivalencias', () => {
    expect(equivalence(15000)).toMatchObject({ n: 10, label: 'coches' });
    expect(equivalence(60000)).toMatchObject({ n: 10, label: 'elefantes' });
  });
  it('cuenta entrenos, volumen, récords y mejora en %', () => {
    const all = [
      s('2026-10-20', 1, 'Press banca', 80, 5),           // antes del periodo: base 93,3
      s('2026-11-03', 2, 'Press banca', 80, 6),           // récord (96)
      s('2026-11-03', 2, 'Sentadilla', 100, 5, 'Cuádriceps'), // primera vez: no es récord
      s('2026-11-10', 3, 'Press banca', 85, 6),           // récord (102)
      s('2026-11-17', 4, 'Press banca', 70, 10),
    ];
    const w = buildWrapped(all, parsePeriod('2026-11')!);
    expect(w).toMatchObject({ workouts: 3, days: 3, sets: 4, volume: 80 * 6 + 500 + 85 * 6 + 700, prs: 2, bestWeeks: 3, favoriteDay: 'martes' });
    expect(w.topExercise).toEqual({ name: 'Press banca', sessions: 3 });
    expect(w.improvement?.exercise).toBe('Press banca');
    expect(w.improvement?.pct).toBeCloseTo(9.3, 1);
    expect(w.topPrs[0]).toMatchObject({ exercise: 'Press banca', weight: 85, reps: 6 });
  });
  it('cuenta todos los entrenos: también los días sin series o solo de peso corporal', () => {
    const all = [s('2026-11-03', 2, 'Press banca', 80, 6)];
    const trained = [{ id: 2, date: '2026-11-03' }, { id: 7, date: '2026-11-05' }, { id: 8, date: '2026-11-07' }, { id: 9, date: '2025-12-30' }];
    const w = buildWrapped(all, parsePeriod('2026-11')!, trained);
    expect(w).toMatchObject({ workouts: 3, days: 3, sets: 1 });
  });
});
