'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ExerciseSelect, type ExOption } from './ExerciseSelect';

/** Formulario para retar a alguien a mejorar su PR. */
export function NewChallenge({ people, exercises, common, initial }: { people: { id: string; name: string }[]; exercises: ExOption[]; common: ExOption[]; initial: string | null }) {
  const router = useRouter();
  const [to, setTo] = useState(initial ?? people[0]?.id ?? '');
  const [ex, setEx] = useState(common[0]?.id ?? exercises.find((e) => e.name === 'Press banca')?.id ?? exercises[0]?.id ?? 0);
  const [weeks, setWeeks] = useState(4);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!people.length) return <p className="muted">Para retar a alguien, primero síguele desde <b>Personas</b>.</p>;
  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const res = await fetch('/api/retos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ opponentId: to, exerciseId: ex, weeks }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    router.replace('/social/retos?enviado=1');
    router.refresh();
  }
  return (
    <form className="stack" style={{ gap: '0.8rem' }} onSubmit={send}>
      <div className="field"><label htmlFor="ch-to">¿A quién retas?</label>
        <select id="ch-to" className="input" value={to} onChange={(e) => setTo(e.target.value)}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      {common.length > 0 && (
        <div className="stack" style={{ gap: '0.3rem' }}><span className="dim" style={{ fontSize: '0.85rem' }}>Lo que hacéis los dos:</span>
          <div className="row chips-scroll" style={{ gap: '0.35rem' }}>{common.map((c) => <button key={c.id} type="button" className={`btn btn-sm${ex === c.id ? ' on' : ''}`} onClick={() => setEx(c.id)}>{c.name}</button>)}</div></div>
      )}
      <ExerciseSelect id="ch-ex" options={exercises} value={ex} onChange={setEx} />
      <div className="stack" style={{ gap: '0.3rem' }}><span className="dim" style={{ fontSize: '0.85rem' }}>Duración</span>
        <div className="row" style={{ gap: '0.35rem' }}>{[2, 4, 6, 8].map((w) => <button key={w} type="button" className={`btn btn-sm${weeks === w ? ' on' : ''}`} aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w} semanas</button>)}</div></div>
      <p className="dim" style={{ fontSize: '0.85rem' }}>⚖️ Es justo aunque uno levante mucho más: gana quien <b>más mejore en %</b> su PR de ese ejercicio desde el día que empieza el reto (con el 1RM estimado, así cuentan peso y repeticiones).</p>
      <button className="btn btn-primary" disabled={busy || !to || !ex}>{busy ? 'Enviando…' : '🏁 Enviar reto'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
