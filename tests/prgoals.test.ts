import { describe, expect, it } from 'vitest';
import { pickDay } from '../src/lib/prgoals';

// banca (id 1): martes de primero; jueves de segundo
const days = [{ weekday: 2, items: [{ exerciseId: 1 }, { exerciseId: 9 }] }, { weekday: 4, items: [{ exerciseId: 8 }, { exerciseId: 1 }] }, { weekday: 6, items: [] }];

describe('pickDay: día lógico para intentar un PR', () => {
  it('elige el día en que el ejercicio va primero', () => {
    expect(pickDay(days, 1, '2026-12-07')).toEqual({ date: '2026-12-08', reason: 'martes: es tu primer ejercicio' }); // lunes → martes
  });
  it('aunque haya antes un día en que va segundo, espera al martes', () => {
    expect(pickDay(days, 1, '2026-12-09').date).toBe('2026-12-15'); // miércoles: salta el jueves 10
  });
  it('si no está en la rutina, el siguiente día de entreno', () => {
    expect(pickDay(days, 5, '2026-12-09').date).toBe('2026-12-10');
  });
  it('sin rutina, el propio día', () => {
    expect(pickDay([], 1, '2026-12-09')).toEqual({ date: '2026-12-09', reason: '' });
  });
});

import { warmup } from '../src/lib/prgoals';
describe('warmup: aproximaciones a un PR', () => {
  it('105 kg × 1 en barra: barra, 60, 80, 90, 97,5', () => {
    expect(warmup(105, 1, 'Barra')).toEqual([
      { weight: 42.5, reps: 10 }, { weight: 62.5, reps: 5 }, { weight: 80, reps: 3 }, { weight: 90, reps: 1 }, { weight: 97.5, reps: 1 },
    ]);
  });
  it('con muchas repeticiones, menos escalones; mancuernas de 2 en 2', () => {
    expect(warmup(26, 9, 'Mancuernas')).toEqual([{ weight: 14, reps: 10 }, { weight: 18, reps: 5 }]); // sin singles: el intento es la 1.ª serie efectiva
  });
  it('pesos bajos en barra: nunca menos que la barra y sin repetir', () => {
    const w = warmup(40, 1, 'Barra');
    expect(w[0]).toEqual({ weight: 20, reps: 10, label: 'solo la barra' });
    expect(new Set(w.map((s) => s.weight)).size).toBe(w.length);
  });
});

describe('incrementos según el material', () => {
  it('poleas: aproximaciones solo en múltiplos de 5 kg', () => {
    for (const s of warmup(70, 8, 'Polea')) expect(s.weight % 5).toBe(0);
  });
  it('mancuernas: nunca 2,5', () => {
    for (const s of warmup(32, 5, 'Mancuernas')) expect(s.weight % 2).toBe(0);
  });
});

import { nextWeight } from '../src/lib/prgoals';
describe('nextWeight: el siguiente peso que existe', () => {
  it('barra 2,5; polea 5; mancuerna 2; y redondea marcas raras', () => {
    expect(nextWeight(100, 'Barra')).toBe(102.5);
    expect(nextWeight(63.8, 'Barra')).toBe(65);
    expect(nextWeight(70, 'Polea')).toBe(75);
    expect(nextWeight(72, 'Polea')).toBe(75);
    expect(nextWeight(26, 'Mancuernas')).toBe(28);
  });
});
