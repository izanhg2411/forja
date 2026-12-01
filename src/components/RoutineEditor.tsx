'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PlanDay } from '@/lib/routine';
import { ExerciseSelect, type ExOption } from './ExerciseSelect';
import { IconDown, IconPlus, IconTrain, IconTrash, IconUp } from './icons';

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Algo ha fallado');
  return data;
}

export function RoutineEditor({ initial, exercises, todayWeekday, today }: {
  initial: PlanDay[] | null; exercises: ExOption[]; todayWeekday: number; today: string;
}) {
  const [days, setDays] = useState(initial);
  const [error, setError] = useState('');

  async function reload() {
    const { routine } = await api('/api/routine', 'GET');
    setDays(routine?.days ?? null);
  }
  async function run(fn: () => Promise<unknown>) {
    setError('');
    try { await fn(); await reload(); } catch (e) { setError((e as Error).message); }
  }

  if (!days) {
    return (
      <div className="card empty">
        <p>Aún no tienes rutina. Créala y apunta qué ejercicios haces cada día de la semana.</p>
        <button className="btn btn-primary" onClick={() => run(() => api('/api/routine', 'POST'))}><IconPlus />Crear mi rutina</button>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    );
  }

  // la semana empieza por hoy, para tener a mano lo que toca
  const ordered = [...days].sort((a, b) => ((a.weekday - todayWeekday + 7) % 7) - ((b.weekday - todayWeekday + 7) % 7));
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="week">
        {ordered.map((d) => (
          <DayCard key={d.weekday} day={d} days={days} exercises={exercises} isToday={d.weekday === todayWeekday} today={today} run={run} />
        ))}
      </div>
    </>
  );
}

function DayCard({ day, days, exercises, isToday, today, run }: {
  day: PlanDay; days: PlanDay[]; exercises: ExOption[]; isToday: boolean; today: string; run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [exId, setExId] = useState(exercises[0]?.id ?? 0);
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('8-12');
  const [confirmClear, setConfirmClear] = useState(false);
  const [starting, setStarting] = useState(false);
  const rest = day.items.length === 0;
  const base = `/api/routine/days/${day.weekday}`;
  const copyFrom = days.filter((d) => d.weekday !== day.weekday && d.items.length);

  async function start() {
    setStarting(true);
    try {
      const { workout } = await api(`${base}/start`, 'POST', { date: today });
      router.push(`/entrenar/${workout.id}`);
    } catch { setStarting(false); }
  }

  return (
    <section className={`card day-card${isToday ? ' today' : ''}${rest ? ' rest' : ''}`} aria-labelledby={`day-${day.weekday}`}>
      <div className="day-head">
        <span id={`day-${day.weekday}`} className="day-name">{day.label}</span>
        <span className="row" style={{ gap: '0.35rem' }}>
          {isToday && <span className="badge">Hoy</span>}
          {rest && <span className="tag">Descanso</span>}
        </span>
      </div>

      <label className="sr-only" htmlFor={`title-${day.weekday}`}>Nombre del día {day.label}</label>
      <input id={`title-${day.weekday}`} className="input" defaultValue={day.title} key={day.title} maxLength={60}
        placeholder={rest ? 'Descanso (o ponle nombre: Pierna…)' : 'Nombre del día'}
        onBlur={(e) => e.target.value.trim() !== day.title && run(() => api(base, 'PATCH', { title: e.target.value }))} />

      {day.items.length > 0 && (
        <ol className="plan-list">
          {day.items.map((it, i) => (
            <li key={it.id} className="plan-item edit">
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block' }}>{it.name}</span>
                <span className="meta">{it.muscle}{it.equipment ? ` · ${it.equipment}` : ''}</span>
              </span>
              <span className="ctrl">
                <input className="mini num" aria-label={`Series de ${it.name}`} inputMode="numeric" defaultValue={it.sets} key={`s${it.sets}`}
                  onBlur={(e) => Number(e.target.value) !== it.sets && run(() => api(`/api/routine/items/${it.id}`, 'PATCH', { sets: e.target.value }))} />
                <span className="dim">×</span>
                <input className="mini num" aria-label={`Repeticiones de ${it.name}`} defaultValue={it.reps} key={`r${it.reps}`}
                  onBlur={(e) => e.target.value.trim() !== it.reps && run(() => api(`/api/routine/items/${it.id}`, 'PATCH', { reps: e.target.value }))} />
                <span className="spacer" />
                <button className="btn btn-ghost btn-icon" style={{ width: 30, minHeight: 34 }} aria-label={`Subir ${it.name}`} disabled={i === 0}
                  onClick={() => run(() => api(`/api/routine/items/${it.id}`, 'PATCH', { move: 'up' }))}><IconUp /></button>
                <button className="btn btn-ghost btn-icon" style={{ width: 30, minHeight: 34 }} aria-label={`Bajar ${it.name}`} disabled={i === day.items.length - 1}
                  onClick={() => run(() => api(`/api/routine/items/${it.id}`, 'PATCH', { move: 'down' }))}><IconDown /></button>
                <button className="btn btn-ghost btn-icon" style={{ width: 30, minHeight: 34 }} aria-label={`Quitar ${it.name}`}
                  onClick={() => run(() => api(`/api/routine/items/${it.id}`, 'DELETE'))}><IconTrash /></button>
              </span>
            </li>
          ))}
        </ol>
      )}

      {adding ? (
        <form className="stack" style={{ gap: '0.6rem', padding: '0.8rem', borderRadius: 12, background: 'var(--bg-2)' }}
          onSubmit={(e) => { e.preventDefault(); run(() => api(`${base}/items`, 'POST', { exerciseId: exId, sets, reps })); }}>
          <ExerciseSelect id={`add-${day.weekday}`} options={exercises} value={exId} onChange={setExId} />
          <div className="row" style={{ gap: '0.5rem', alignItems: 'end' }}>
            <div className="field" style={{ width: '5.5rem' }}><label htmlFor={`sets-${day.weekday}`}>Series</label>
              <input id={`sets-${day.weekday}`} className="input num" inputMode="numeric" value={sets} onChange={(e) => setSets(e.target.value)} /></div>
            <div className="field" style={{ width: '6.5rem' }}><label htmlFor={`reps-${day.weekday}`}>Reps</label>
              <input id={`reps-${day.weekday}`} className="input num" value={reps} onChange={(e) => setReps(e.target.value)} /></div>
            <button className="btn btn-primary">Añadir</button>
            <button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cerrar</button>
          </div>
        </form>
      ) : (
        <div className="row" style={{ gap: '0.4rem' }}>
          <button className="btn btn-sm" onClick={() => setAdding(true)}><IconPlus />Ejercicio</button>
          {copyFrom.length > 0 && (
            <select className="input btn-sm" style={{ width: 'auto', minHeight: 36, padding: '0 0.6rem', borderRadius: 999 }} value=""
              aria-label={`Copiar otro día en ${day.label}`}
              onChange={(e) => e.target.value && run(() => api(`${base}/copy`, 'POST', { from: e.target.value }))}>
              <option value="">Copiar de…</option>
              {copyFrom.map((d) => <option key={d.weekday} value={d.weekday}>{d.label}{d.title ? ` · ${d.title}` : ''}</option>)}
            </select>
          )}
          {!rest && (confirmClear
            ? <><button className="btn btn-sm btn-danger" onClick={() => { setConfirmClear(false); run(() => api(base, 'DELETE')); }}>Vaciar</button>
                <button className="btn btn-sm btn-ghost" onClick={() => setConfirmClear(false)}>No</button></>
            : <button className="btn btn-sm btn-ghost" onClick={() => setConfirmClear(true)} aria-label={`Vaciar ${day.label}`}><IconTrash /></button>)}
        </div>
      )}

      {!rest && (
        <button className={`btn ${isToday ? 'btn-primary' : ''}`} onClick={start} disabled={starting}>
          <IconTrain />{starting ? 'Preparando…' : isToday ? 'Empezar el de hoy' : `Entrenar ${day.label.toLowerCase()} hoy`}
        </button>
      )}
    </section>
  );
}
