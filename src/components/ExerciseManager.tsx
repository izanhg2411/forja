'use client';
import { useMemo, useState } from 'react';
import { IconPlus, IconTrash } from './icons';

type Ex = { id: number; name: string; muscle: string; equipment: string; own: boolean };
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function ExerciseManager({ initial, muscles, equipment }: { initial: Ex[]; muscles: string[]; equipment: string[] }) {
  const [list, setList] = useState(initial);
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState(muscles[0]);
  const [equip, setEquip] = useState(equipment[0]);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const [filterEquip, setFilterEquip] = useState('');

  const visible = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return list.filter((x) => (!filterEquip || x.equipment === filterEquip) && words.every((w) => norm(`${x.name} ${x.muscle} ${x.equipment}`).includes(w)));
  }, [list, q, filterEquip]);
  // grupos en el orden de siempre, más cualquiera antiguo que tenga algún ejercicio propio
  const groups = [...muscles, ...[...new Set(list.map((x) => x.muscle))].filter((m) => !muscles.includes(m))];

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/exercises', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, muscle, equipment: equip }) });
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
        <h2 style={{ fontSize: '1.05rem', marginBottom: '0.7rem' }}>Añadir uno propio</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.7rem', alignItems: 'end' }}>
          <div className="field"><label htmlFor="ex-name">Nombre</label>
            <input id="ex-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} placeholder="Ej.: Remo Meadows" /></div>
          <div className="field"><label htmlFor="ex-muscle">Grupo muscular</label>
            <select id="ex-muscle" className="input" value={muscle} onChange={(e) => setMuscle(e.target.value)}>
              {muscles.map((m) => <option key={m}>{m}</option>)}
            </select></div>
          <div className="field"><label htmlFor="ex-equip">Material</label>
            <select id="ex-equip" className="input" value={equip} onChange={(e) => setEquip(e.target.value)}>
              {equipment.map((m) => <option key={m}>{m}</option>)}
            </select></div>
          <button className="btn btn-primary"><IconPlus />Añadir</button>
        </div>
        {error && <p className="error" role="alert" style={{ marginTop: '0.6rem' }}>{error}</p>}
      </form>

      <div className="row" style={{ gap: '0.6rem' }}>
        <input className="input" type="search" style={{ maxWidth: 360 }} placeholder="Buscar ejercicio, músculo o agarre…" aria-label="Buscar ejercicio" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ width: 'auto' }} aria-label="Filtrar por material" value={filterEquip} onChange={(e) => setFilterEquip(e.target.value)}>
          <option value="">Todo el material</option>
          {equipment.map((m) => <option key={m}>{m}</option>)}
        </select>
        <span className="muted" style={{ fontSize: '0.9rem' }}>{visible.length} de {list.length}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem', alignItems: 'start' }}>
        {groups.map((m) => {
          const items = visible.filter((x) => x.muscle === m).sort((a, b) => a.name.localeCompare(b.name, 'es'));
          if (!items.length) return null;
          return (
            <section key={m} className="card">
              <h2 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>{m} <span className="dim num">{items.length}</span></h2>
              <ul className="list" style={{ gap: 0 }}>
                {items.map((x) => (
                  <li key={x.id} className="row between" style={{ borderTop: '1px solid var(--line)', padding: '0.35rem 0', minHeight: 44, flexWrap: 'nowrap' }}>
                    <span style={{ minWidth: 0 }}>{x.name} {x.own && <span className="badge" style={{ marginLeft: '0.3rem' }}>Tuyo</span>}
                      {x.equipment && <span className="dim" style={{ display: 'block', fontSize: '0.8rem' }}>{x.equipment}</span>}</span>
                    {x.own && (pendingDelete === x.id
                      ? <span className="row" style={{ gap: '0.3rem', flexWrap: 'nowrap' }}>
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
      {visible.length === 0 && <div className="card empty"><p>No hay ejercicios con esa búsqueda. Puedes añadirlo arriba.</p></div>}
      <p className="dim" style={{ fontSize: '0.88rem' }}>Al borrar un ejercicio propio también se borran sus series y se quita de tu rutina.</p>
    </div>
  );
}
