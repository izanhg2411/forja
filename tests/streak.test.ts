import { describe, expect, it } from 'vitest';
import { computeStreak } from '@/lib/streak';

// Rutina de Izan: entrena martes, miércoles, viernes, sábado y domingo; descansa lunes y jueves.
const IZAN = new Set([2, 3, 5, 6, 7]);
// diciembre de 2026: el día 1 es martes
const d = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const week1 = [d(1), d(2), d(4), d(5), d(6)]; // semana perfecta (mar, mié, vie, sáb, dom)

describe('racha', () => {
  it('sin rutina no hay racha; sin entrenos tampoco', () => {
    expect(computeStreak(new Set(), [d(1)], d(2)).status).toBe('no_routine');
    expect(computeStreak(IZAN, [], d(2))).toMatchObject({ status: 'none', current: 0 });
  });

  it('los días de descanso no rompen la racha', () => {
    const s = computeStreak(IZAN, week1, d(7)); // lunes 7, descanso
    expect(s).toMatchObject({ status: 'ok', current: 7, since: d(1) });
  });

  it('hoy toca entrenar y aún no has ido: la racha sigue, con aviso', () => {
    const s = computeStreak(IZAN, week1, d(8)); // martes 8
    expect(s).toMatchObject({ status: 'train_today', current: 8 });
  });

  it('fallar el martes e ir el miércoles NO compensa (el miércoles ya tocaba)', () => {
    const s = computeStreak(IZAN, [...week1, d(9)], d(9)); // falla mar 8, va mié 9
    expect(s).toMatchObject({ status: 'at_risk', debts: [d(8)], nextRestDay: d(10) });
  });

  it('compensa entrenando el jueves (su descanso)', () => {
    const s = computeStreak(IZAN, [...week1, d(9), d(10)], d(10));
    expect(s).toMatchObject({ status: 'ok', debts: [], current: 10 });
    // y al día siguiente sigue intacta
    expect(computeStreak(IZAN, [...week1, d(9), d(10), d(11)], d(11))).toMatchObject({ status: 'ok', current: 11 });
  });

  it('si tampoco va el jueves, la racha se rompe y empieza de nuevo cuando vuelve', () => {
    const roto = computeStreak(IZAN, [...week1, d(9)], d(11)); // viernes 11, sin ir aún
    expect(roto).toMatchObject({ status: 'none', current: 0, best: 9 });
    const vuelta = computeStreak(IZAN, [...week1, d(9), d(11)], d(11));
    expect(vuelta).toMatchObject({ status: 'ok', current: 1, since: d(11), best: 9 });
  });

  it('dos fallos seguidos: el jueves paga uno y el otro queda para el lunes', () => {
    const s = computeStreak(IZAN, [...week1, d(10)], d(11)); // falla mar 8 y mié 9, va jue 10
    expect(s).toMatchObject({ status: 'at_risk', current: 11, debts: [d(9)], nextRestDay: d(14) }); // toca viernes y aún debe el miércoles
    const lunes = computeStreak(IZAN, [...week1, d(10), d(11), d(12), d(13)], d(14));
    expect(lunes).toMatchObject({ status: 'at_risk', debts: [d(9)], nextRestDay: d(14) });
    const pagado = computeStreak(IZAN, [...week1, d(10), d(11), d(12), d(13), d(14)], d(14));
    expect(pagado).toMatchObject({ status: 'ok', debts: [], current: 14 });
  });

  it('entrenar un descanso sin deudas es un extra y no cambia nada', () => {
    expect(computeStreak(IZAN, [...week1, d(7)], d(7))).toMatchObject({ status: 'ok', current: 7 });
  });

  it('rutina sin descansos: un fallo rompe la racha al día siguiente', () => {
    const all = new Set([1, 2, 3, 4, 5, 6, 7]);
    expect(computeStreak(all, [d(1), d(2)], d(3))).toMatchObject({ status: 'train_today', current: 3 });
    expect(computeStreak(all, [d(1), d(2)], d(4))).toMatchObject({ status: 'none', current: 0, best: 2 });
  });
});
