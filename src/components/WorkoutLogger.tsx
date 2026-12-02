'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Exercise, Workout, WorkoutReview } from '@/db/schema';
import { ReviewCard } from './ReviewCard';
import { increment } from '@/lib/increment';
import { ShareCard } from './ShareCard';
import { e1rm, round1 } from '@/lib/calc';
import { bigKg, kg, longDate } from '@/lib/format';
import { ExerciseSelect } from './ExerciseSelect';
import { findSubstitutes } from '@/lib/substitute';
import { IconCopy, IconPlus, IconTimer, IconTrash, IconTrophy } from './icons';

type SetRow = { id: number; exerciseId: number; weight: number; reps: number; rpe: number | null; e1rm: number; isRecord: boolean; restSec?: number | null };
type Group = { exerciseId: number; name: string; muscle: string; sets: SetRow[] };
type Detail = { workout: Workout; groups: Group[] };
type Last = Record<number, { weight: number; reps: number; date: string }>;
type PlanItem = { id: number; exerciseId: number; name: string; muscle?: string; sets: number; reps: string; goal?: string | null; target?: { weight: number; reps: number; up: boolean } | null };

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Algo ha fallado');
  return data;
}

export function WorkoutLogger({ initial, exercises, last, plan, review: initialReview = null }: { initial: Detail; exercises: Exercise[]; last: Last; plan: PlanItem[] | null; review?: WorkoutReview | null }) {
  const router = useRouter();
  const [workout, setWorkout] = useState(initial.workout);
  const [groups, setGroups] = useState(initial.groups);
  // con plan: el primer ejercicio del plan que aún no esté completo; sin plan: el último usado
  const rawDone = (gs: Group[], exId: number) => gs.find((g) => g.exerciseId === exId)?.sets.length ?? 0;
  const subsOf = (gs: Group[]) => findSubstitutes((plan ?? []).filter((p) => p.muscle).map((p) => ({ exerciseId: p.exerciseId, muscle: p.muscle! })),
    gs.map((g) => ({ exerciseId: g.exerciseId, muscle: g.muscle, sets: g.sets.length })));
  // series hechas de un ejercicio del plan (o de su sustituto, si cambiaste de máquina)
  const doneOf = (gs: Group[], exId: number) => rawDone(gs, subsOf(gs).get(exId) ?? exId);
  const firstEx = plan?.find((p) => doneOf(initial.groups, p.exerciseId) < p.sets)?.exerciseId
    ?? initial.groups.at(-1)?.exerciseId ?? plan?.[0]?.exerciseId ?? exercises[0]?.id ?? 0;
  const [exerciseId, setExerciseId] = useState(firstEx);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [review, setReview] = useState<WorkoutReview | null>(initialReview);
  const [finishing, setFinishing] = useState(false);
  const reviewRef = useRef<HTMLDivElement>(null);
  const [rest, setRest] = useState<{ until: number; total: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const weightRef = useRef<HTMLInputElement>(null);

  const options = useMemo(() => exercises.map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment })), [exercises]);

  // Propone peso y repeticiones: última serie de hoy de ese ejercicio, o la del último día
  function suggestionFor(exId: number) {
    const today = groups.find((g) => g.exerciseId === exId)?.sets.at(-1);
    if (today) return { weight: today.weight, reps: today.reps, from: 'hoy' as const };
    // con rutina: el objetivo de hoy (peso sugerido por la progresión)
    const target = plan?.find((p) => p.exerciseId === exId)?.target;
    if (target) return { weight: target.weight, reps: target.reps, from: 'objetivo' as const };
    const prev = last[exId];
    return prev ? { ...prev, from: 'antes' as const } : null;
  }
  const suggestion = suggestionFor(exerciseId);

  useEffect(() => {
    const s = suggestionFor(exerciseId);
    setWeight(s ? String(s.weight) : '');
    setReps(s ? String(s.reps) : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId]);

  // Temporizador de descanso
  useEffect(() => {
    if (!rest) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= rest.until) {
        clearInterval(t);
        setRest(null);
        navigator.vibrate?.([200, 100, 200]);
        flash('¡Descanso terminado!');
      }
    }, 250);
    return () => clearInterval(t);
  }, [rest]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  async function saveMeta(patch: Partial<Pick<Workout, 'title' | 'notes' | 'date'>>) {
    try {
      const { workout: w } = await api(`/api/workouts/${workout.id}`, 'PATCH', patch);
      setWorkout(w);
    } catch (e) { setError((e as Error).message); }
  }

  async function addSet(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setError('');
    try {
      const { set } = await api(`/api/workouts/${workout.id}/sets`, 'POST', { exerciseId, weight, reps, rpe });
      const ex = exercises.find((x) => x.id === exerciseId)!;
      setGroups((gs) => {
        const copy = gs.map((g) => ({ ...g, sets: [...g.sets] }));
        let g = copy.find((x) => x.exerciseId === exerciseId);
        if (!g) { g = { exerciseId, name: ex.name, muscle: ex.muscle, sets: [] }; copy.push(g); }
        g.sets.push(set);
        return copy;
      });
      const hadHistory = Boolean(last[exerciseId]) || groups.some((g) => g.exerciseId === exerciseId);
      if (set.isRecord && hadHistory && set.weight > 0) {
        flash(`🏆 ¡Nuevo récord en ${ex.name}: ${kg(set.e1rm)} kg 1RM est.!`);
      }
      setRpe('');
      startRest(90);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function removeSet(id: number) {
    try {
      await api(`/api/sets/${id}`, 'DELETE');
      setGroups((gs) => gs.map((g) => ({ ...g, sets: g.sets.filter((s) => s.id !== id) })).filter((g) => g.sets.length));
    } catch (e) { setError((e as Error).message); }
  }

  async function removeWorkout() {
    await api(`/api/workouts/${workout.id}`, 'DELETE');
    router.push('/historial');
    router.refresh();
  }

  function startRest(seconds: number) {
    setNow(Date.now());
    setRest({ until: Date.now() + seconds * 1000, total: seconds });
  }

  async function finish() {
    setFinishing(true); setError('');
    try {
      const { review: r } = await api(`/api/workouts/${workout.id}/finish`, 'POST');
      setReview(r);
      setRest(null);
      requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      router.refresh();
    } catch (e) { setError((e as Error).message); }
    finally { setFinishing(false); }
  }

  function pick(exId: number) {
    setExerciseId(exId);
    requestAnimationFrame(() => { weightRef.current?.focus(); weightRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  }

  // los ± van al ritmo del material: poleas de 5 en 5, mancuernas de 2 en 2, barra de 2,5 en 2,5
  const curEx = exercises.find((x) => x.id === exerciseId);
  const kgStep = (curEx && increment(curEx.equipment, Number(weight) || 0)) || 2.5;
  const step = (setter: (v: string) => void, value: string, delta: number, min = 0) =>
    setter(String(Math.max(min, round1((Number(value) || 0) + delta))));

  const totalSets = groups.reduce((n, g) => n + g.sets.length, 0);
  const volume = groups.reduce((n, g) => n + g.sets.reduce((m, s) => m + s.weight * s.reps, 0), 0);
  const remaining = rest ? Math.max(0, Math.ceil((rest.until - now) / 1000)) : 0;
  const preview = Number(weight) > 0 && Number(reps) > 0 ? e1rm(Number(weight), Number(reps)) : 0;

  return (
    <div className="stack" style={{ gap: '1.25rem' }}>
      <div className="stack workout-head" style={{ gap: '0.5rem' }}>
        <Link href="/historial" className="dim" style={{ fontSize: '0.9rem' }}>← Historial</Link>
        <label className="sr-only" htmlFor="title">Nombre del entrenamiento</label>
        <input id="title" className="input" style={{ fontFamily: 'var(--display)', fontStretch: '75%', fontWeight: 800, fontSize: '1.9rem', textTransform: 'uppercase', background: 'transparent', border: '1px solid transparent', padding: '0.2rem 0.4rem', marginLeft: '-0.4rem' }}
          defaultValue={workout.title} placeholder="Pon un nombre (Pierna, Empuje…)" maxLength={80}
          onBlur={(e) => e.target.value !== workout.title && saveMeta({ title: e.target.value })} />
        <div className="row" style={{ gap: '0.5rem' }}>
          <label className="sr-only" htmlFor="date">Fecha</label>
          <input id="date" type="date" className="input" style={{ width: 'auto', minHeight: 38, padding: '0.3rem 0.6rem' }}
            defaultValue={workout.date} onChange={(e) => e.target.value && saveMeta({ date: e.target.value })} />
          <span className="muted" style={{ fontSize: '0.92rem' }}>{longDate(workout.date)} · <span className="num">{totalSets}</span> series · {bigKg(volume)}</span>
        </div>
      </div>

      {plan && plan.length > 0 && (
        <section className="card stack" style={{ gap: '0.6rem' }} aria-label="Plan de hoy">
          <div className="row between">
            <span className="eyebrow">Objetivos de hoy</span>
            <span className="muted num" style={{ fontSize: '0.9rem' }}>
              {plan.filter((p) => doneOf(groups, p.exerciseId) >= p.sets).length}/{plan.length} ejercicios
            </span>
          </div>
          <ol className="plan-list" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
            {plan.map((p) => {
              const done = doneOf(groups, p.exerciseId);
              const complete = done >= p.sets;
              return (
                <li key={p.id}>
                  <button type="button" className={`plan-item plan-pick${complete ? ' done' : ''}`} aria-pressed={exerciseId === p.exerciseId}
                    onClick={() => pick(p.exerciseId)}>
                    <span>{complete && <span className="check" aria-hidden="true">✓ </span>}{p.name}
                      <span className="meta" style={{ display: 'block' }}>{p.sets} × {p.reps}</span>
                      {(() => { const sub = subsOf(groups).get(p.exerciseId); const g = sub && groups.find((x) => x.exerciseId === sub); return g ? <span className="meta" style={{ display: 'block', color: 'var(--good)' }}>↔ Cambiado por {g.name}</span> : null; })()}
                      {p.goal && <span className="meta" style={{ display: 'block', color: p.target?.up ? 'var(--accent)' : undefined }}>{p.target?.up ? '⬆ ' : '🎯 '}{p.goal}</span>}</span>
                    <span className="num" aria-label={`${done} de ${p.sets} series`}>{done}/{p.sets}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {review && <div ref={reviewRef}><ReviewCard review={review} /><ShareCard review={review} title={workout.title} date={workout.date} /></div>}

      {groups.length === 0 && (
        <div className="card empty">
          <IconTrophy />
          <p>Elige un ejercicio abajo, ajusta peso y repeticiones y pulsa <strong>Guardar serie</strong>.</p>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.exerciseId} className="card stack" style={{ gap: '0.6rem' }} aria-labelledby={`ex-${g.exerciseId}`}>
          <div className="row between">
            <div className="row" style={{ gap: '0.5rem' }}>
              <h2 id={`ex-${g.exerciseId}`} style={{ fontSize: '1.2rem' }}>{g.name}</h2>
              <span className="tag">{g.muscle}</span>
            </div>
            <button className="btn btn-sm" onClick={() => pick(g.exerciseId)}><IconPlus />Serie</button>
          </div>
          <table className="set-table">
            <thead><tr><th>#</th><th>Peso</th><th>Reps</th><th>RPE</th><th>1RM est.</th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              {g.sets.map((s, i) => (
                <tr key={s.id} className={s.isRecord ? 'record' : undefined}>
                  <td className="dim num">{i + 1}</td>
                  <td className="num">{s.weight > 0 ? `${kg(s.weight)} kg` : <span className="muted" style={{ fontFamily: 'var(--body)', fontWeight: 500 }}>Corporal</span>}</td>
                  <td className="num">{s.reps}</td>
                  <td className="muted">{s.rpe ?? '—'}</td>
                  <td>{s.weight > 0 ? <span className="num">{kg(s.e1rm)}</span> : <span className="dim">—</span>} {s.isRecord && <span className="badge" title="Mejor 1RM estimado hasta ese momento">PR</span>}</td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-icon" aria-label={`Repetir serie ${i + 1}`} title="Repetir esta serie"
                      onClick={() => { setExerciseId(g.exerciseId); setTimeout(() => { setWeight(String(s.weight)); setReps(String(s.reps)); weightRef.current?.focus(); }); }}><IconCopy /></button>
                    <button className="btn btn-ghost btn-icon" aria-label={`Borrar serie ${i + 1}`} title="Borrar serie" onClick={() => removeSet(s.id)}><IconTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}

      <section className="card stack" aria-label="Notas">
        <label htmlFor="notes" className="eyebrow">Notas</label>
        <textarea id="notes" className="input" defaultValue={workout.notes} maxLength={1000}
          placeholder="Sensaciones, molestias, qué cambiar la próxima vez…"
          onBlur={(e) => e.target.value !== workout.notes && saveMeta({ notes: e.target.value })} />
      </section>

      {totalSets > 0 && (
        <button className="btn btn-primary" disabled={finishing} onClick={finish} style={{ minHeight: 52 }}>
          {finishing ? 'Calculando tu nota…' : review ? 'Volver a puntuar el entrenamiento' : 'Terminar entrenamiento'}
        </button>
      )}

      <div className="row between">
        {confirmDelete
          ? <span className="row"><span className="muted">¿Borrar el entrenamiento entero?</span>
              <button className="btn btn-sm btn-danger" onClick={removeWorkout}>Sí, borrar</button>
              <button className="btn btn-sm" onClick={() => setConfirmDelete(false)}>Cancelar</button></span>
          : <button className="btn btn-sm btn-danger" onClick={() => setConfirmDelete(true)}><IconTrash />Borrar entrenamiento</button>}
      </div>

      <form className="card logger stack" style={{ gap: '0.7rem', boxShadow: '0 -12px 40px rgba(0,0,0,.45)', borderColor: '#3a3f47' }} onSubmit={addSet} aria-label="Registrar serie">
        <div className="row between" style={{ gap: '0.5rem' }}>
          <span className="muted" style={{ fontSize: '0.88rem' }}>
            {suggestion ? <>{suggestion.from === 'hoy' ? 'Última serie de hoy' : suggestion.from === 'objetivo' ? 'Objetivo de hoy' : 'La última vez'}: <strong className="num">{kg(suggestion.weight)} kg × {suggestion.reps}</strong></> : 'Primera vez con este ejercicio'}
            {preview > 0 && <> · 1RM est. <span className="num">{kg(preview)}</span></>}
          </span>
          {rest
            ? <span className="timer running" role="timer" aria-live="off">
                <IconTimer /><span className="num">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRest((r) => r && { ...r, until: r.until + 15000 })}>+15 s</button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRest(null)}>Parar</button>
              </span>
            : <button type="button" className="btn btn-sm btn-ghost" onClick={() => startRest(90)}><IconTimer />Descanso 1:30</button>}
        </div>
        <div className="logger-grid">
          <div className="ex"><ExerciseSelect id="exercise" options={options} value={exerciseId} onChange={setExerciseId} /></div>
          <div className="field">
            <label htmlFor="weight">Peso (kg)</label>
            <div className="stepper">
              <button type="button" aria-label={`Quitar ${String(kgStep).replace('.', ',')} kg`} onClick={() => step(setWeight, weight, -kgStep)}>−</button>
              <input ref={weightRef} id="weight" className="input num" inputMode="decimal" type="number" step="0.25" min="0" required value={weight} onChange={(e) => setWeight(e.target.value)} />
              <button type="button" aria-label={`Añadir ${String(kgStep).replace('.', ',')} kg`} onClick={() => step(setWeight, weight, kgStep)}>+</button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="reps">Reps</label>
            <div className="stepper">
              <button type="button" aria-label="Una repetición menos" onClick={() => step(setReps, reps, -1, 1)}>−</button>
              <input id="reps" className="input num" inputMode="numeric" type="number" min="1" step="1" required value={reps} onChange={(e) => setReps(e.target.value)} />
              <button type="button" aria-label="Una repetición más" onClick={() => step(setReps, reps, 1, 1)}>+</button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="rpe">RPE</label>
            <select id="rpe" className="input" value={rpe} onChange={(e) => setRpe(e.target.value)}>
              <option value="">—</option>
              {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => <option key={v} value={v}>{String(v).replace('.', ',')}</option>)}
            </select>
          </div>
          <button className="btn btn-primary go" disabled={busy || !exerciseId}>{busy ? 'Guardando…' : 'Guardar serie'}</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </form>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
