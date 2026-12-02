import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { StartRoutineDay } from '@/components/StartRoutineDay';
import { scoreColor } from '@/components/ReviewCard';
import { StreakBadge, streakMessage } from '@/components/StreakBadge';
import { getUser } from '@/lib/auth';
import { monthCalendar, type DayStatus } from '@/lib/calendar';
import { shiftDate, todayMadrid } from '@/lib/data';
import { longDate } from '@/lib/format';
import { weekdayOf } from '@/lib/routine';
import { userStreak } from '@/lib/social';
import { allGoals } from '@/lib/prgoals';
import { GoalPlan } from '@/components/GoalPlan';
import { listExercises } from '@/lib/data';
import { PrGoals } from '@/components/PrGoals';

export const metadata: Metadata = { title: 'Calendario' };

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const LABEL: Record<DayStatus, string> = {
  done: 'Entrenado', extra: 'Entrenado en descanso (extra o compensa)', missed: 'Tocaba y no fuiste', today: 'Hoy toca',
  planned: 'Toca entrenar', rest: 'Descanso', before: 'Toca entrenar',
};

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const sp = await searchParams;
  const me = (await getUser())!;
  const today = todayMadrid();
  const month = sp.m && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : today.slice(0, 7);
  const db = await getDb();
  const [cal, streak, goals, exList] = await Promise.all([monthCalendar(db, me.id, month, today), userStreak(db, me.id, today), allGoals(db, me.id, today), listExercises(db, me.id)]);
  const goalDays = new Map(goals.map((g) => [g.date, g.status]));
  const selected = sp.d && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) ? sp.d : month === today.slice(0, 7) ? today : `${month}-01`;
  const day = cal.days.find((d) => d.date === selected);
  const [y, m] = month.split('-').map(Number);
  const prev = shiftDate(`${month}-01`, -1).slice(0, 7);
  const next = shiftDate(`${month}-01`, 32).slice(0, 7);
  const planForSel = cal.routine?.days.find((d) => d.weekday === weekdayOf(selected));

  return (
    <div className="stack" style={{ gap: '1.3rem' }}>
      <div className="row between">
        <h1>Calendario</h1>
        <span className="row" style={{ gap: '0.5rem' }}><StreakBadge s={streak} /><span className="dim" style={{ fontSize: '0.85rem' }}>{streakMessage(streak, true, today)}</span></span>
      </div>

      <section className="card stack" style={{ gap: '0.9rem' }}>
        <div className="row between">
          <Link href={`/calendario?m=${prev}`} className="btn btn-sm btn-icon" aria-label="Mes anterior" scroll={false}>‹</Link>
          <h2 style={{ textTransform: 'capitalize' }}>{MONTHS[m - 1]} {y}</h2>
          <Link href={`/calendario?m=${next}`} className="btn btn-sm btn-icon" aria-label="Mes siguiente" scroll={false}>›</Link>
        </div>
        {!cal.hasRoutine && <p className="muted" style={{ fontSize: '0.9rem' }}>Aún no tienes rutina: <Link href="/rutina">guárdala</Link> y aquí verás marcados los días que te toca ir.</p>}
        <div className="cal-grid" role="grid" aria-label={`Calendario de ${MONTHS[m - 1]} de ${y}`}>
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d} className="cal-head" role="columnheader">{d}</span>)}
          {cal.days.map((d) => (
            <Link key={d.date} href={`/calendario?m=${month}&d=${d.date}`} scroll={false} role="gridcell"
              className={`cal-day ${d.inMonth ? `s-${d.status}` : 'out'}${d.date === selected ? ' sel' : ''}${d.date === today ? ' is-today' : ''}`}
              aria-label={`${longDate(d.date)}: ${LABEL[d.status]}${d.planTitle ? ` (${d.planTitle})` : ''}`} aria-current={d.date === today ? 'date' : undefined}>
              <span className="n">{Number(d.date.slice(8))}</span>
              {goalDays.has(d.date) && <span className="goal" aria-label="objetivo de PR">{goalDays.get(d.date) === 'done' ? '✅' : '🎯'}</span>}
              {d.inMonth && d.workouts.find((w) => w.score != null) && <span className="sc" style={{ background: scoreColor(d.workouts.find((w) => w.score != null)!.score!) }} />}
            </Link>
          ))}
        </div>
        <div className="cal-legend">
          <span><i className="lg s-planned" />Toca entrenar</span>
          <span><i className="lg s-done" />Entrenado</span>
          <span><i className="lg s-extra" />Extra / compensa</span>
          <span><i className="lg s-missed" />Fallado</span>
          <span><i className="lg sc-dot" />Nota del día</span>
        </div>
        {cal.hasRoutine && (
          <p className="dim" style={{ fontSize: '0.85rem' }}>
            Este mes: <span className="num">{cal.summary.done}</span> de <span className="num">{cal.summary.planned}</span> días de rutina hechos
            {cal.summary.extra > 0 && <> · <span className="num">{cal.summary.extra}</span> en días de descanso</>}
            {cal.summary.missed > 0 && <> · <span className="num" style={{ color: 'var(--bad)' }}>{cal.summary.missed}</span> fallados</>}
          </p>
        )}
      </section>

      {day && (
        <section className="card stack" style={{ gap: '0.6rem' }} aria-live="polite">
          <div className="row between">
            <h2>{longDate(day.date).replace(/^./, (c) => c.toUpperCase())}</h2>
            <span className={`tag`}>{LABEL[day.status]}</span>
          </div>
          {goals.filter((g) => g.date === day.date).map((g) => <GoalPlan key={g.id} g={g} />)}
          {planForSel && planForSel.items.length > 0 ? (
            <p className="muted" style={{ fontSize: '0.92rem' }}><strong style={{ color: 'var(--text)' }}>{planForSel.title || planForSel.label}:</strong> {planForSel.items.map((i) => `${i.name} ${i.sets}×${i.reps}`).join(', ')}</p>
          ) : <p className="muted">Día de descanso en tu rutina.</p>}
          {day.workouts.map((w) => (
            <Link key={w.id} href={`/entrenar/${w.id}`} className="row between card" style={{ padding: '0.6rem 0.9rem', textDecoration: 'none' }}>
              <span><strong>{w.title || 'Entrenamiento'}</strong> <span className="muted">· {w.sets} series</span></span>
              {w.score != null ? <span className="score-pill" style={{ background: scoreColor(w.score) }}>{w.score}</span> : <span className="dim" style={{ fontSize: '0.85rem' }}>sin nota</span>}
            </Link>
          ))}
          {day.date === today && planForSel?.items.length && !day.workouts.some((w) => w.sets > 0) ? <div><StartRoutineDay weekday={weekdayOf(today)} today={today} /></div> : null}
        </section>
      )}
      <PrGoals goals={goals.filter((g) => g.status !== 'missed' || g.date >= shiftDate(today, -14))} exercises={exList.map((x) => ({ id: x.id, name: x.name, muscle: x.muscle }))} />
    </div>
  );
}
