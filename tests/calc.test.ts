import { describe, expect, it } from 'vitest';
import { e1rm, isoWeekKey, markRecords, progressByDay, weekStreak } from '@/lib/calc';

describe('e1rm (Epley)', () => {
  it('con 1 repetición es el propio peso', () => expect(e1rm(100, 1)).toBe(100));
  it('aplica peso × (1 + reps/30) redondeado a un decimal', () => {
    expect(e1rm(100, 5)).toBe(116.7);
    expect(e1rm(60, 10)).toBe(80);
  });
  it('a partir de 12 repeticiones cuenta como 12 (la fórmula se dispara)', () => {
    expect(e1rm(60, 24)).toBe(84);
    expect(e1rm(60, 12)).toBe(e1rm(60, 30));
  });
  it('devuelve 0 con peso o reps no válidos', () => {
    expect(e1rm(0, 10)).toBe(0);
    expect(e1rm(50, 0)).toBe(0);
  });
});

describe('markRecords', () => {
  const s = (id: number, date: string, weight: number, reps: number) => ({ id, date, weight, reps, workoutId: 1 });
  it('marca solo las series que superan el mejor 1RM anterior', () => {
    const out = markRecords([s(1, '2026-01-01', 60, 5), s(2, '2026-01-01', 60, 5), s(3, '2026-01-08', 65, 3), s(4, '2026-01-08', 70, 1)]);
    expect(out.map((x) => x.isRecord)).toEqual([true, false, true, false]);
  });
  it('ordena por fecha aunque lleguen desordenadas', () => {
    const out = markRecords([s(5, '2026-02-01', 80, 5), s(1, '2026-01-01', 100, 5)]);
    expect(out.find((x) => x.id === 1)!.isRecord).toBe(true);
    expect(out.find((x) => x.id === 5)!.isRecord).toBe(false);
  });
});

describe('progressByDay', () => {
  it('agrupa por día con mejor 1RM, peso máximo y volumen', () => {
    const p = progressByDay([
      { id: 1, date: '2026-01-02', weight: 50, reps: 10, workoutId: 1 },
      { id: 2, date: '2026-01-01', weight: 60, reps: 5, workoutId: 1 },
      { id: 3, date: '2026-01-02', weight: 55, reps: 8, workoutId: 1 },
    ]);
    expect(p).toEqual([
      { date: '2026-01-01', bestE1rm: 70, topWeight: 60, volume: 300 },
      { date: '2026-01-02', bestE1rm: 69.7, topWeight: 55, volume: 940 },
    ]);
  });
});

describe('semanas', () => {
  it('calcula la semana ISO, también en cambio de año', () => {
    expect(isoWeekKey('2026-12-01')).toBe('2026-W49');
    expect(isoWeekKey('2027-01-01')).toBe('2026-W53');
    expect(isoWeekKey('2025-12-29')).toBe('2026-W01');
  });
  it('cuenta semanas seguidas; la actual sin entrenar no rompe la racha', () => {
    const dates = ['2026-11-30', '2026-11-25', '2026-11-17', '2026-11-03'];
    expect(weekStreak(dates, '2026-12-01')).toBe(3);
    expect(weekStreak(['2026-11-25', '2026-11-17'], '2026-12-01')).toBe(2);
    expect(weekStreak(['2026-11-10'], '2026-12-01')).toBe(0);
  });
});
