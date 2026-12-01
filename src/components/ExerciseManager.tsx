'use client';
import { useState } from 'react';
import { IconPlus, IconTrash } from './icons';

type Ex = { id: number; name: string; muscle: string; own: boolean };

export function ExerciseManager({ initial, muscles }: { initial: Ex[]; muscles: string[] }) {
  const [list, setList] = useState(initial);
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState(muscles[0]);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<number | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/exercises', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, muscle }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? 'No se pudo guardar');
    setList((l) => [...l, { ...data.exercise, own: true }]);
    setName('');
  }

  async function remove(id: number) {
    const res = await fetch(`/api/exercises/${id}`, { method: 'DELETE' });
    if (res.ok) setList((l) => l.filter((x) => x.id !== id));
    else setError((await res.json().catch(() => ({}))).error ?? 'No se pudo borrar');
    setPendingDelete(null);
  }

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <form className="card" onSubmit={add} aria-label="Nuevo ejercicio">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.7rem', alignItems: 'end' }}>
          <div className="field"><label htmlFor="ex-name">Nombre</label>
            <input id="ex-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} placeholder="Ej.: Press Arnold" /></div>
          <div className="field"><label htmlFor="ex-muscle">Grupo muscular</label>
            <select id="ex-muscle" className="input" value={muscle} onChange={(e) => setMuscle(e.target.value)}>
              {muscles.map((m) => <option key={m}>{m}</option>)}
            </select></div>
          <button className="btn btn-primary"><IconPlus />Añadir</button>
        </div>
        {error && <p className="error" role="alert" style={{ marginTop: '0.6rem' }}>{error}</p>}
      </form>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
        {muscles.map((m) => {
          const items = list.filter((x) => x.muscle === m).sort((a, b) => a.name.localeCompare(b.name, 'es'));
          if (!items.length) return null;
          return (
            <section key={m} className="card">
              <h2 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>{m} <span className="dim num">{items.length}</span></h2>
              <ul className="list" style={{ gap: 0 }}>
                {items.map((x) => (
                  <li key={x.id} className="row between" style={{ borderTop: '1px solid var(--line)', padding: '0.35rem 0', minHeight: 44 }}>
                    <span>{x.name} {x.own && <span className="badge" style={{ marginLeft: '0.3rem' }}>Tuyo</span>}</span>
                    {x.own && (pendingDelete === x.id
                      ? <span className="row" style={{ gap: '0.3rem' }}>
                          <button className="btn btn-sm btn-danger" onClick={() => remove(x.id)}>Borrar</button>
                          <button className="btn btn-sm btn-ghost" onClick={() => setPendingDelete(null)}>No</button>
                        </span>
                      : <button className="btn btn-ghost btn-icon" aria-label={`Borrar ${x.name}`} onClick={() => setPendingDelete(x.id)}><IconTrash /></button>)}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="dim" style={{ fontSize: '0.88rem' }}>Al borrar un ejercicio propio también se borran sus series.</p>
    </div>
  );
}
