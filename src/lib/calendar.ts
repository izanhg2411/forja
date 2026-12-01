import { and, eq, gte, lte, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { sets, workouts } from '@/db/schema';
import { shiftDate } from './data';
import { getRoutine, weekdayOf } from './routine';

export type DayStatus = 'done' | 'extra' | 'missed' | 'today' | 'planned' | 'rest' | 'before';
export type CalendarDay = {
  date: string; inMonth: boolean; status: DayStatus; planTitle: string | null;
  workouts: { id: number; title: string; sets: number; score: number | null }[];
};

/** Estado de un día según la rutina y lo entrenado. */
export function dayStatus(opts: { date: string; today: string; planned: boolean; trained: boolean; firstDay: string | null }): DayStatus {
  const { date, today, planned, trained, firstDay } = opts;
  if (trained) return planned ? 'done' : 'extra';
  if (date === today) return planned ? 'today' : 'rest';
  if (date > today) return planned ? 'planned' : 'rest';
  if (!firstDay || date < firstDay) return planned ? 'before' : 'rest'; // antes de empezar a usar la app no cuenta como fallo
  return planned ? 'missed' : 'rest';
}

/** Días del mes (semanas completas, de lunes a domingo) con su estado. month = AAAA-MM. */
export async function monthCalendar(db: DB, userId: string, month: string, today: string) {
  const first = `${month}-01`;
  const start = shiftDate(first, -(weekdayOf(first) - 1));
  const lastOfMonth = shiftDate(`${shiftDate(first, 32).slice(0, 7)}-01`, -1);
  const end = shiftDate(lastOfMonth, 7 - weekdayOf(lastOfMonth));
  const routine = await getRoutine(db, userId);
  const plan = new Map((routine?.days ?? []).filter((d) => d.items.length).map((d) => [d.weekday, d]));
  const ws = await db.select({ id: workouts.id, date: workouts.date, title: workouts.title, score: workouts.score, n: sql<number>`count(${sets.id})::int` })
    .from(workouts).leftJoin(sets, eq(sets.workoutId, workouts.id))
    .where(and(eq(workouts.userId, userId), gte(workouts.date, start), lte(workouts.date, end)))
    .groupBy(workouts.id).orderBy(workouts.date, workouts.id);
  const [firstRow] = await db.select({ d: sql<string | null>`min(${workouts.date})` }).from(workouts).where(eq(workouts.userId, userId));
  const firstDay = firstRow?.d ?? null;

  const days: CalendarDay[] = [];
  for (let d = start; d <= end; d = shiftDate(d, 1)) {
    const mine = ws.filter((w) => w.date === d).map((w) => ({ id: w.id, title: w.title, sets: Number(w.n), score: w.score }));
    const p = plan.get(weekdayOf(d));
    days.push({
      date: d, inMonth: d.slice(0, 7) === month, planTitle: p ? p.title || p.label : null, workouts: mine,
      status: dayStatus({ date: d, today, planned: Boolean(p), trained: mine.some((w) => w.sets > 0), firstDay }),
    });
  }
  const inMonth = days.filter((d) => d.inMonth);
  return {
    days,
    hasRoutine: plan.size > 0,
    routine,
    summary: {
      planned: inMonth.filter((d) => ['done', 'missed', 'today', 'planned'].includes(d.status)).length,
      done: inMonth.filter((d) => d.status === 'done').length,
      extra: inMonth.filter((d) => d.status === 'extra').length,
      missed: inMonth.filter((d) => d.status === 'missed').length,
    },
  };
}
