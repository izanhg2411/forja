'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Algo ha fallado');
  return data;
}
const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
const day = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

export type Goal = { id: number; name: string; date: string; weight: number; reps: number; status: 'done' | 'today' | 'pending' | 'missed'; auto?: boolean };
const CHIP = { done: ['✅ Conseguido', 'var(--good)'], today: ['🔥 Hoy', 'var(--accent)'], pending: ['🎯 Pendiente', '#ffd23f'], missed: ['⏳ No llegó', 'var(--dim)'] } as const;

/** Botón de «Tu próxima subida»: crea el objetivo en el día lógico (el que ese ejercicio va primero). */
export function AddPrGoal({ exerciseId, weight, reps, after }: { exerciseId: number; weight: number; reps: number; after: string | null }) {
  const router = useRouter();
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function add(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation(); setBusy(true);
    try { const { goal, reason } = await api('/api/prgoals', 'POST', { exerciseId, weight, reps, after }); setMsg(`📅 Puesto el ${day(goal.date)}${reason ? ` (${reason.split(': ')[1]})` : ''}`); router.refresh(); }
    catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  }
  return msg ? <Link href="/calendario" className="dim" style={{ fontSize: '0.9rem' }} onClick={(e) => e.stopPropagation()}>{msg} · ver calendario →</Link>
    : <button type="button" className="btn btn-sm" onClick={add} disabled={busy} style={{ width: 'fit-content' }}>📅 Ponerlo en el calendario</button>;
}

/** Lista de objetivos de PR + formulario (en el calendario). */
export function PrGoals({ goals, exercises }: { goals: Goal[]; exercises: { id: number; name: string; muscle: string }[] }) {
  const router = useRouter();
  const [f, setF] = useState({ exerciseId: '', weight: '', reps: '1', date: '' });
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const { goal, reason } = await api('/api/prgoals', 'POST', { exerciseId: f.exerciseId, weight: f.weight.replace(',', '.'), reps: f.reps, date: f.date || null });
      setMsg(`Puesto el ${day(goal.date)}${reason ? ` · ${reason.split(': ')[1]}` : ''}`); setF({ ...f, weight: '', date: '' }); router.refresh();
    } catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  }
  async function del(id: number) { await api(`/api/prgoals/${id}`, 'DELETE'); router.refresh(); }
  return (
    <section className="card stack pr-goals" style={{ gap: '0.8rem' }}>
      <h2>🎯 Objetivos de PR</h2>
      {goals.length === 0 ? <p className="dim">Aún no hay objetivos. Cuando tu coach tenga fechas de subida, aparecerán aquí solos; también puedes poner uno tú abajo.</p>
        : <p className="dim" style={{ fontSize: '0.85rem' }}>Los «Automáticos» los pone tu coach el día en que ese ejercicio va primero. Toca el día en el calendario para ver el plan de aproximación.</p>}
      {goals.map((g) => (
        <div key={g.id} className="row between" style={{ gap: '0.6rem', padding: '0.5rem 0', borderBottom: '1px solid var(--line)', opacity: g.status === 'missed' ? 0.6 : 1 }}>
          <span><b>{g.name}</b> <span className="num">{kg(g.weight)} kg × {g.reps}</span><br /><span className="dim" style={{ fontSize: '0.85rem' }}>{day(g.date)}</span></span>
          <span className="row" style={{ gap: '0.4rem', flexWrap: 'nowrap' }}>
            <span style={{ color: CHIP[g.status][1], fontWeight: 700, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{CHIP[g.status][0]}</span>
            {g.auto ? <span className="tag" title="Lo pone tu coach según tu progreso">Automático</span>
              : <button type="button" className="btn btn-sm" aria-label={`Borrar objetivo de ${g.name}`} onClick={() => del(g.id)}>✕</button>}
          </span>
        </div>
      ))}
      <form onSubmit={add} className="stack" style={{ gap: '0.6rem' }}>
        <p style={{ fontWeight: 700 }}>Nuevo objetivo</p>
        <select className="input" required value={f.exerciseId} onChange={(e) => setF({ ...f, exerciseId: e.target.value })} aria-label="Ejercicio">
          <option value="">Elige ejercicio…</option>
          {exercises.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.muscle}</option>)}
        </select>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
          <div className="field"><label htmlFor="pg-w">Peso (kg)</label><input id="pg-w" className="input num" inputMode="decimal" required value={f.weight} onChange={(e) => setF({ ...f, weight: e.target.value })} /></div>
          <div className="field"><label htmlFor="pg-r">Repeticiones</label><input id="pg-r" className="input num" inputMode="numeric" required value={f.reps} onChange={(e) => setF({ ...f, reps: e.target.value })} /></div>
        </div>
        <div className="field"><label htmlFor="pg-d">Día <span className="dim">(vacío = el día lógico: cuando ese ejercicio va primero)</span></label>
          <input id="pg-d" type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Añadir objetivo'}</button>
        {msg && <p className="dim" role="status">{msg}</p>}
      </form>
    </section>
  );
}
