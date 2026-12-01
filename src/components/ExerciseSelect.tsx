'use client';
import { useMemo, useState } from 'react';

export type ExOption = { id: number; name: string; muscle: string; equipment: string };

/** Selector de ejercicio con buscador: con ~100 ejercicios, filtrar por texto es más rápido que desplazarse. */
export function ExerciseSelect({ id, options, value, onChange, label = 'Ejercicio' }: {
  id: string; options: ExOption[]; value: number; onChange: (id: number) => void; label?: string;
}) {
  const [q, setQ] = useState('');
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const groups = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const list = options.filter((o) => {
      const hay = norm(`${o.name} ${o.muscle} ${o.equipment}`);
      return words.every((w) => hay.includes(w)) || o.id === value;
    });
    const m = new Map<string, ExOption[]>();
    for (const o of list) m.set(o.muscle, [...(m.get(o.muscle) ?? []), o]);
    return [...m];
  }, [options, q, value]);
  const count = groups.reduce((n, [, l]) => n + l.length, 0);

  return (
    <div className="field" style={{ gap: '0.35rem' }}>
      <label htmlFor={id}>{label}</label>
      <input className="input" type="search" placeholder="Buscar: polea, curl, máquina…" value={q} aria-label={`Buscar ${label.toLowerCase()}`}
        onChange={(e) => {
          setQ(e.target.value);
          // si la búsqueda deja un único resultado, se elige solo
          const words = norm(e.target.value).split(/\s+/).filter(Boolean);
          const hits = options.filter((o) => words.every((w) => norm(`${o.name} ${o.muscle} ${o.equipment}`).includes(w)));
          if (words.length && hits.length && !hits.some((h) => h.id === value)) onChange(hits[0].id);
        }}
        style={{ minHeight: 40 }} />
      <select id={id} className="input" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {groups.map(([muscle, list]) => (
          <optgroup key={muscle} label={muscle}>
            {list.map((o) => <option key={o.id} value={o.id}>{o.name}{o.equipment ? ` · ${o.equipment}` : ''}</option>)}
          </optgroup>
        ))}
      </select>
      {q && <span className="dim" style={{ fontSize: '0.8rem' }}>{count} {count === 1 ? 'resultado' : 'resultados'}</span>}
    </div>
  );
}
