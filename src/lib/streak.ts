/**
 * Racha de entrenamientos según la rutina semanal.
 *
 * Reglas:
 *  - Los días de descanso de la rutina no rompen la racha.
 *  - Si un día que tocaba entrenar no entrenas, queda una «deuda».
 *  - Una deuda solo se paga entrenando en un día de DESCANSO (ir al siguiente día de entreno no
 *    compensa, porque ese también tocaba). Cada día de descanso paga una deuda, la más antigua.
 *  - Si llega un día de descanso, hay deudas pendientes y ese día no entrenas, la racha se rompe.
 *  - Si la rutina no tiene días de descanso, no se puede compensar: un fallo rompe la racha.
 *  - Hoy todavía no cuenta como fallo: «te toca entrenar hoy» o «hoy es tu día para compensar».
 *  - La racha cuenta días seguidos desde que empezó (descansos incluidos) y empieza el primer día que entrenas.
 */

export type StreakStatus = 'no_routine' | 'none' | 'ok' | 'train_today' | 'at_risk' | 'broken_today';

export type Streak = {
  current: number; // días de racha (incluido hoy si ya está «cubierto» o pendiente)
  best: number;
  status: StreakStatus;
  debts: string[]; // días de entreno fallados pendientes de compensar
  nextRestDay: string | null; // cuándo puede compensar
  since: string | null;
};

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
const weekday = (iso: string) => ((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7) + 1; // 1 = lunes

export function computeStreak(trainingWeekdays: Set<number>, trainedDates: Iterable<string>, today: string): Streak {
  if (trainingWeekdays.size === 0) return { current: 0, best: 0, status: 'no_routine', debts: [], nextRestDay: null, since: null };
  const trained = new Set(trainedDates);
  const past = [...trained].filter((d) => d <= today).sort();
  if (!past.length) return { current: 0, best: 0, status: 'none', debts: [], nextRestDay: null, since: null };

  const hasRest = trainingWeekdays.size < 7;
  let start: string | null = null;
  let debts: string[] = [];
  let best = 0;

  const close = (lastDay: string) => {
    if (start) best = Math.max(best, daysBetween(start, lastDay) + 1);
    start = null;
    debts = [];
  };

  for (let d = past[0]; d < today; d = addDays(d, 1)) {
    const isTraining = trainingWeekdays.has(weekday(d));
    const did = trained.has(d);
    if (!start) {
      if (did) start = d; // la racha empieza el primer día que entrenas
      else continue;
    }
    if (isTraining) {
      if (!did) {
        if (!hasRest) { close(addDays(d, -1)); continue; }
        debts.push(d);
      }
    } else if (debts.length) {
      if (did) debts.shift(); // compensa la deuda más antigua
      else { close(addDays(d, -1)); continue; } // descanso sin compensar: se rompe
    }
  }

  // hoy
  const todayTraining = trainingWeekdays.has(weekday(today));
  const didToday = trained.has(today);
  if (!start && didToday) start = today;
  let status: StreakStatus = start ? 'ok' : 'none';
  if (start) {
    if (todayTraining && !didToday) status = debts.length ? 'at_risk' : 'train_today';
    else if (!todayTraining && debts.length) {
      if (didToday) debts.shift();
      status = debts.length ? 'at_risk' : 'ok';
    } else if (debts.length) status = 'at_risk';
  }

  let nextRestDay: string | null = null;
  if (debts.length && hasRest) {
    for (let d = today; ; d = addDays(d, 1)) if (!trainingWeekdays.has(weekday(d))) { nextRestDay = d; break; }
  }
  const current = start ? daysBetween(start, today) + 1 : 0;
  return { current, best: Math.max(best, current), status, debts, nextRestDay, since: start };
}
