'use client';
import { useState } from 'react';
import { IconTrash } from './icons';

type W = { id: number; date: string; weightKg: number };
const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);

/** Historial de peso corporal: apuntar, borrar y gráfica. */
export function WeightLog({ initial, today }: { initial: W[]; today: string }) {
  const [list, setList] = useState(initial);
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');

  async function call(url: string, method: string, body?: unknown) {
    setError('');
    const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    setList(data.weights);
  }

  const W_ = 560, H = 150, pad = 26;
  const vals = list.map((w) => w.weightKg);
  const lo = Math.min(...vals) - 1, hi = Math.max(...vals) + 1;
  const x = (i: number) => pad + (list.length === 1 ? (W_ - 2 * pad) / 2 : (i / (list.length - 1)) * (W_ - 2 * pad));
  const y = (v: number) => 12 + (1 - (v - lo) / (hi - lo)) * (H - 36);
  const change = list.length > 1 ? list[list.length - 1].weightKg - list[0].weightKg : 0;

  return (
    <section className="card stack" aria-labelledby="peso">
      <div className="row between">
        <h2 id="peso">Peso corporal</h2>
        {list.length > 0 && <span className="num">{kg(list[list.length - 1].weightKg)} kg {list.length > 1 && <span className={change > 0 ? '' : 'muted'} style={{ fontSize: '0.85rem' }}>({change > 0 ? '+' : ''}{kg(change)} kg)</span>}</span>}
      </div>
      {list.length > 1 && (
        <svg viewBox={`0 0 ${W_} ${H}`} className="chart" role="img" aria-label={`Peso de ${kg(list[0].weightKg)} a ${kg(list[list.length - 1].weightKg)} kg`}>
          <path d={list.map((w, i) => `${i ? 'L' : 'M'}${x(i)},${y(w.weightKg)}`).join(' ')} fill="none" stroke="#ff8a3d" strokeWidth="2.5" strokeLinejoin="round" />
          {list.map((w, i) => <circle key={w.id} cx={x(i)} cy={y(w.weightKg)} r="3.5" fill="#ff8a3d"><title>{`${w.date}: ${kg(w.weightKg)} kg`}</title></circle>)}
          <text x={pad} y={H - 4}>{list[0].date}</text>
          <text x={W_ - pad} y={H - 4} textAnchor="end">{list[list.length - 1].date}</text>
        </svg>
      )}
      <form className="row" style={{ alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); call('/api/peso', 'POST', { date, weightKg: weight.replace(',', '.') }).then(() => setWeight('')); }}>
        <div className="field"><label htmlFor="w-date">Fecha</label><input id="w-date" type="date" className="input" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field" style={{ width: '7rem' }}><label htmlFor="w-kg">Peso (kg)</label><input id="w-kg" className="input num" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} required /></div>
        <button className="btn btn-primary">Apuntar</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {list.length > 0 && (
        <details>
          <summary className="muted" style={{ cursor: 'pointer', fontSize: '0.9rem' }}>Ver registros ({list.length})</summary>
          <ul className="list" style={{ gap: 0, marginTop: '0.4rem' }}>
            {[...list].reverse().map((w) => (
              <li key={w.id} className="row between" style={{ borderTop: '1px solid var(--line)', padding: '0.3rem 0' }}>
                <span>{w.date}</span><span className="num">{kg(w.weightKg)} kg</span>
                <button className="btn btn-ghost btn-icon" aria-label={`Borrar el peso del ${w.date}`} onClick={() => call(`/api/peso/${w.id}`, 'DELETE')}><IconTrash /></button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="dim" style={{ fontSize: '0.82rem' }}>Los rangos de fuerza y el dibujo del cuerpo usan tu último peso.</p>
    </section>
  );
}
