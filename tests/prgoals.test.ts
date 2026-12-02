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
