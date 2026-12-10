import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { StartRoutineDay } from '@/components/StartRoutineDay';
import { StartWorkout } from '@/components/StartWorkout';
import { WorkoutList } from '@/components/WorkoutList';
import { getUser } from '@/lib/auth';
import { dashboard, listWorkouts, shiftDate, todayMadrid } from '@/lib/data';
import { loadCoach } from '@/lib/coach';
import { allGoals } from '@/lib/prgoals';
import { GoalPlan } from '@/components/GoalPlan';
import { NextRankUp } from '@/components/NextRankUp';
import { scoreColor } from '@/components/ReviewCard';
import { weightHistory } from '@/lib/body';
import { daysSinceWeighIn } from '@/lib/weigh';
import { pendingChallenges } from '@/lib/challenges';

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
import { bigKg, dayMonth } from '@/lib/format';
import { getRoutine, weekdayOf } from '@/lib/routine';
import { goalsFor, goalText } from '@/lib/goals';
import { userStreak } from '@/lib/social';
import { StreakBadge, streakMessage } from '@/components/StreakBadge';
import { PushPrompt } from '@/components/PushPrompt';
import { VerifyEmailCard } from '@/components/VerifyEmailCard';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { mailEnabled } from '@/lib/mail';

export const metadata: Metadata = { title: 'Entrenar' };

export default async function TrainPage() {
  const user = (await getUser())!;
  const db = await getDb();
  const needsVerify = !user.isDemo && mailEnabled() && !(await db.select({ v: users.emailVerifiedAt }).from(users).where(eq(users.id, user.id)))[0]?.v;
  const today = todayMadrid();
  const [stats, recent, routine, streak, coach] = await Promise.all([dashboard(db, user.id, today), listWorkouts(db, user.id, 4), getRoutine(db, user.id), userStreak(db, user.id, today), loadCoach(db, user.id, today)]);
  // resumen: todo diciembre y hasta el 15 de enero, el del año; la primera semana de cada mes, el del mes pasado
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [ty, tm, td] = today.split('-').map(Number);
  const wrapped = !stats.totalWorkouts ? null
    : tm === 12 ? { key: String(ty), label: `de ${ty}` }
    : tm === 1 && td <= 15 ? { key: String(ty - 1), label: `de ${ty - 1}` }
    : td <= 7 ? { key: tm === 1 ? `${ty - 1}-12` : `${ty}-${String(tm - 1).padStart(2, '0')}`, label: `de ${MES[(tm + 10) % 12]}` } : null;
  const invites = await pendingChallenges(db, user.id);
  const sinceWeigh = daysSinceWeighIn(await weightHistory(db, user.id), today);
  const wd = weekdayOf(today);
  const plan = routine?.days.find((d) => d.weekday === wd) ?? null;
  // si hoy hay varios, el que tiene series (y sin terminar antes que terminado)
  const todays = recent.filter((w) => w.date === today)
    .sort((a, b) => b.setCount - a.setCount || Number(Boolean(a.finishedAt)) - Number(Boolean(b.finishedAt)))[0];
  // descanso con un día de entreno pendiente: se ofrece recuperarlo hoy para no perder la racha
  const debt = !plan?.items.length && !todays ? streak.debts[0] : undefined;
  const recover = debt ? routine?.days.find((d) => d.weekday === weekdayOf(debt) && d.items.length) ?? null : null;
  const ago = (d: string) => (d === shiftDate(today, -1) ? 'ayer' : `del ${DAYS[new Date(d + 'T12:00:00Z').getUTCDay()]}`);
  const doneToday = Boolean(todays?.finishedAt);
  // próximo día de entreno (desde mañana), con su fecha
  let nextDate: string | null = null;
  for (let k = 1; k <= 7 && routine; k++) {
    const d = shiftDate(today, k);
    if (routine.days.find((x) => x.weekday === weekdayOf(d))?.items.length) { nextDate = d; break; }
  }
  const nextPlan = nextDate ? routine!.days.find((x) => x.weekday === weekdayOf(nextDate!))! : null;
  // lo que se enseña: el plan de hoy mientras no lo hayas terminado; si no, el siguiente día de entreno
  const showToday = Boolean(plan?.items.length) && !doneToday;
  const shown = showToday ? plan : recover ?? nextPlan;
  const shownDate = showToday ? today : nextDate;
  const goals = shown?.items.length && shownDate ? await goalsFor(db, user.id, shown.items, recover ? today : shownDate, showToday ? todays?.id : undefined) : [];
  const when = (d: string) => (d === shiftDate(today, 1) ? 'Mañana' : `El ${DAYS[new Date(d + 'T12:00:00Z').getUTCDay()]}`);
  const maxWeek = Math.max(3, ...stats.weeks.map((w) => w.count));
  const maxMuscle = Math.max(1, ...stats.muscles.map((m) => m.sets));

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row between">
        <div>
          <p className="eyebrow">Hola, {user.name.split(' ')[0]}</p>
          <h1>{doneToday ? '¡Hecho por hoy!' : todays ? 'Sigue donde lo dejaste' : stats.totalWorkouts ? '¿Qué toca hoy?' : 'Tu primer entrenamiento'}</h1>
        </div>
        {doneToday
          ? <Link href={`/entrenar/${todays!.id}`} className="btn">Ver el de hoy{todays!.score != null && <span className="score-pill" style={{ background: scoreColor(todays!.score), width: '1.7rem', height: '1.7rem', minWidth: 0 }}>{todays!.score}</span>}</Link>
          : todays
          ? <Link href={`/entrenar/${todays.id}`} className="btn btn-primary">Continuar el de hoy</Link>
          : plan?.items.length ? <StartRoutineDay weekday={wd} today={today} />
          : recover ? <StartRoutineDay weekday={recover.weekday} today={today} label={`Recuperar el ${ago(debt!)}`} />
          : <StartWorkout today={today} />}
      </div>

      {(streak.status === 'at_risk' || streak.status === 'train_today' || streak.status === 'no_routine') && (
        <p className="card" role="status" style={{ borderColor: streak.status === 'at_risk' ? 'var(--bad)' : 'var(--accent)', color: streak.status === 'at_risk' ? 'var(--bad)' : 'var(--text)', padding: '0.8rem 1rem' }}>
          {streak.status === 'at_risk' ? '🔥 ' : ''}{streakMessage(streak, true, today)}
        </p>
      )}

      {(await allGoals(db, user.id, today)).filter((g) => g.date === today).map((g) => <GoalPlan key={g.id} g={g} />)}
      <NextRankUp ups={coach.report.ups} today={today} />
      {invites > 0 && (
        <Link href="/social/retos" className="card coach-card" style={{ borderColor: 'var(--accent)' }}>
          <span style={{ fontSize: '1.5rem' }} aria-hidden="true">🏁</span>
          <span><span className="eyebrow" style={{ display: 'block' }}>Te han retado</span>{invites === 1 ? 'Tienes un reto esperando tu respuesta.' : `Tienes ${invites} retos esperando tu respuesta.`}</span>
          <span aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--accent)' }}>›</span>
        </Link>
      )}
      {wrapped && (
        <Link href={`/resumen?p=${wrapped.key}`} className="card coach-card wrapped-card">
          <span style={{ fontSize: '1.5rem' }} aria-hidden="true">🎁</span>
          <span><span className="eyebrow" style={{ display: 'block' }}>IronRivals Wrapped</span>Ya está tu resumen {wrapped.label}: récords, kilos levantados y más. ¡Compártelo!</span>
          <span aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--accent)' }}>›</span>
        </Link>
      )}
      {(sinceWeigh == null || sinceWeigh >= 7) && (
        <Link href="/progreso#peso" className="card coach-card weigh-card">
          <span style={{ fontSize: '1.5rem' }} aria-hidden="true">⚖️</span>
          <span><span className="eyebrow" style={{ display: 'block' }}>Toca pesarse</span>{sinceWeigh == null ? 'Apunta tu peso y ve tu evolución semana a semana.' : `Hace ${sinceWeigh} días que no te pesas. Apúntalo en un momento.`}</span>
          <span aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--accent)' }}>›</span>
        </Link>
      )}
      {needsVerify && <VerifyEmailCard email={user.email} />}
      {!user.isDemo && <PushPrompt />}
      {/* las subidas ya salen en «Tu próxima subida»: aquí solo otros avisos (estancamientos…) */}
      {coach.report.headline?.tone === 'warn' && coach.report.sessionsAnalyzed >= 3 && (
        <Link href="/coach" className="card coach-card" style={{ borderColor: '#f5c542' }}>
          <span style={{ fontSize: '1.5rem' }} aria-hidden="true">⚠️</span>
          <span><span className="eyebrow" style={{ display: 'block' }}>Tu coach</span>{coach.report.headline.text}</span>
          <span aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--accent)' }}>›</span>
        </Link>
      )}

      <section className="card stack" style={{ gap: '0.7rem' }} aria-labelledby="hoy-toca">
        <div className="row between">
          <h2 id="hoy-toca">{recover ? <>Recupera el entreno {ago(debt!)}: <span style={{ color: 'var(--accent)' }}>{recover.title || recover.label}</span></>
            : showToday ? <>Objetivos de hoy: <span style={{ color: 'var(--accent)' }}>{plan!.title || plan!.label}</span></>
            : shown && nextDate ? <>{when(nextDate)} te toca: <span style={{ color: 'var(--accent)' }}>{shown.title || shown.label}</span></>
            : routine ? 'Hoy descansas' : 'Tu rutina'}</h2>
          <Link href="/rutina" className="btn btn-ghost btn-sm">{routine ? 'Editar rutina' : 'Crear rutina'}</Link>
        </div>
        {recover && <p className="muted" style={{ fontSize: '0.92rem' }}>Hoy te toca descansar, pero si lo entrenas hoy no pierdes la racha.</p>}
        {!recover && !showToday && routine && (doneToday || !plan?.items.length) && (
          <p className="muted" style={{ fontSize: '0.92rem' }}>
            {doneToday ? <>Hoy ya has entrenado{todays!.score != null && <> (nota <strong style={{ color: scoreColor(todays!.score) }}>{todays!.score}/10</strong>)</>}. </> : 'Hoy es tu día de descanso. '}
            {nextDate && nextDate !== shiftDate(today, 1) && 'Mañana descansas. '}
            {nextDate && <>Estos son tus objetivos para {nextDate === shiftDate(today, 1) ? 'mañana' : `el ${DAYS[new Date(nextDate + 'T12:00:00Z').getUTCDay()]}`}:</>}
          </p>
        )}
        {shown?.items.length ? (
          <>
            <ol className="plan-list" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
              {shown.items.map((it) => {
                const g = goals.find((x) => x.exerciseId === it.exerciseId);
                return (
                  <li key={it.id} className="plan-item" style={{ gridTemplateColumns: '1fr' }}>
                    <span>{it.name} <span className="num muted" style={{ fontSize: '0.85rem' }}>· {it.sets}×{it.reps}</span></span>
                    {g && <span className="meta" style={{ color: g.suggestion?.reason === 'subir' ? 'var(--accent)' : undefined }}>{g.suggestion?.reason === 'subir' ? '⬆ ' : '🎯 '}{goalText(g)}</span>}
                  </li>
                );
              })}
            </ol>
          </>
        ) : routine ? (
          <p className="muted">Tu rutina aún no tiene ejercicios. Si hoy quieres entrenar igualmente, empieza un entrenamiento libre.</p>
        ) : (
          <p className="muted">Guarda tu semana fija (qué ejercicios haces cada día) y la app te dirá cada día lo que toca.</p>
        )}
      </section>

      <section className="stats" aria-label="Resumen">
        <div className="stat"><div className="value"><StreakBadge s={streak} /></div><div className="label">racha · mejor {streak.best} {streak.best === 1 ? 'día' : 'días'}</div></div>
        <div className="stat"><div className="value num">{stats.last28Workouts}</div><div className="label">entrenamientos en 28 días</div></div>
        <div className="stat"><div className="value num">{bigKg(stats.last28Volume)}</div><div className="label">volumen en 28 días</div></div>
        <div className="stat"><div className="value num">{stats.totalWorkouts}</div><div className="label">entrenamientos en total</div></div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <section className="card stack">
          <h2>Últimas 8 semanas</h2>
          <svg viewBox="0 0 480 170" className="chart" role="img"
            aria-label={`Entrenamientos por semana: ${stats.weeks.map((w) => w.count).join(', ')}`}>
            {stats.weeks.map((w, i) => {
              const h = (w.count / maxWeek) * 110;
              const { day, month } = dayMonth(w.start);
              const cx = i * 60 + 30;
              return (
                <g key={w.start}>
                  <rect x={cx - 17} y={140 - h} width="34" height={Math.max(h, 3)} rx="7"
                    fill={i === 7 ? '#ff8a3d' : w.count ? '#5b4a3e' : '#2b2f35'} />
                  {w.count > 0 && <text x={cx} y={133 - h} textAnchor="middle" style={{ fill: '#f1efe9', fontWeight: 700, fontSize: 14 }}>{w.count}</text>}
                  <text x={cx} y="162" textAnchor="middle" style={{ fontSize: 13 }}>{i === 7 ? 'esta' : `${day} ${month}`}</text>
                </g>
              );
            })}
          </svg>
        </section>
        <section className="card stack">
          <h2>Series por músculo <span className="dim" style={{ fontSize: '0.9rem', textTransform: 'none', fontWeight: 500 }}>· 28 días</span></h2>
          {stats.muscles.length ? (
            <div className="bars">
              {stats.muscles.map((m) => (
                <div className="bar-row" key={m.muscle}>
                  <span>{m.muscle}</span>
                  <span className="bar-track"><span className="bar-fill" style={{ display: 'block', width: `${(m.sets / maxMuscle) * 100}%` }} /></span>
                  <span className="num" style={{ textAlign: 'right' }}>{m.sets}</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">Aquí verás qué músculos entrenas más cuando registres series.</p>}
        </section>
      </div>

      <section className="stack">
        <div className="row between">
          <h2>Recientes</h2>
          {recent.length > 0 && <Link href="/historial" className="btn btn-ghost btn-sm">Ver historial</Link>}
        </div>
        {recent.length ? <WorkoutList workouts={recent} /> : (
          <div className="card empty">
            <p>Todavía no has registrado nada. Empieza un entrenamiento y apunta tu primera serie.</p>
            <StartWorkout today={today} />
          </div>
        )}
      </section>
    </div>
  );
}
