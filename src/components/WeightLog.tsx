'use client';
import { useMemo, useState } from 'react';
import { IconTrash } from './icons';
import { daysSinceWeighIn } from '@/lib/weigh';

type W = { id: number; date: string; weightKg: number };
const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${kg(Math.abs(n))}`;
const DAY = 86400000;
const t = (d: string) => Date.parse(d + 'T12:00:00Z');
const short = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const RANGES = { '1M': 31, '3M': 92, '6M': 183, '1A': 366, Todo: Infinity } as const;
type Range = keyof typeof RANGES;

/** Peso corporal: apuntar cada semana, gráfica con tendencia y estadísticas de la evolución. */
export function WeightLog({ initial, today }: { initial: W[]; today: string }) {
  const [list, setList] = useState(initial);
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState('');
  const [error, setError] = useState(''), [ok, setOk] = useState('');
  const [range, setRange] = useState<Range>('3M');

  async function call(url: string, method: string, body?: unknown) {
    setError(''); setOk('');
    const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? 'No se pudo'); return false; }
    setList(data.weights);
    return true;
  }

  const shown = useMemo(() => list.filter((w) => t(today) - t(w.date) <= RANGES[range] * DAY), [list, range, today]);
  const last = list[list.length - 1];
  const since = daysSinceWeighIn(list, today);

  // estadísticas
  const stats = useMemo(() => {
    if (list.length < 2) return null;
    const first = shown[0] ?? list[0];
    const monthAgo = [...list].reverse().find((w) => t(today) - t(w.date) >= 28) ?? null;
    const span = (t(last.date) - t(first.date)) / DAY;
    const vals = shown.map((w) => w.weightKg);
    return {
      total: last.weightKg - list[0].weightKg,
      inRange: last.weightKg - first.weightKg,
      month: monthAgo ? last.weightKg - monthAgo.weightKg : null,
      perWeek: span >= 7 ? ((last.weightKg - first.weightKg) / span) * 7 : null,
      min: Math.min(...vals), max: Math.max(...vals),
    };
  }, [list, shown, last, today]);

  // gráfica
  const W_ = 600, H = 220, L = 38, R = 12, T = 12, B = 26;
  const pts = shown.length ? shown : [];
  const vals = pts.map((w) => w.weightKg);
  const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.5);
  const t0 = pts.length ? t(pts[0].date) : 0, t1 = pts.length ? Math.max(t(pts[pts.length - 1].date), t0 + DAY) : 1;
  const x = (d: string) => L + ((t(d) - t0) / (t1 - t0)) * (W_ - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const step = Math.max(1, Math.ceil((hi - lo) / 4));
  const ticks = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  // tendencia: media de los pesajes de las 3 últimas semanas en cada punto (quita el ruido de un día malo)
  const trend = pts.map((w) => {
    const near = pts.filter((v) => t(v.date) <= t(w.date) && t(w.date) - t(v.date) <= 21 * DAY);
    return { date: w.date, v: near.reduce((s, v) => s + v.weightKg, 0) / near.length };
  });
  const line = (p: { date: string; v: number }[]) => p.map((q, i) => `${i ? 'L' : 'M'}${x(q.date).toFixed(1)},${y(q.v).toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `${line(pts.map((w) => ({ date: w.date, v: w.weightKg })))} L${x(pts[pts.length - 1].date)},${H - B} L${x(pts[0].date)},${H - B} Z` : '';

  return (
    <section className="card stack weight-log" aria-labelledby="peso-t" id="peso" style={{ gap: '0.9rem' }}>
      <div className="row between">
        <h2 id="peso-t">⚖️ Peso corporal</h2>
        {last && <span className="num" style={{ fontSize: '1.5rem', fontWeight: 800 }}>{kg(last.weightKg)} kg</span>}
      </div>

      {since == null ? <p className="weigh-reminder">Apunta tu peso para empezar a ver tu evolución. Lo ideal: <b>una vez por semana</b>, el mismo día, por la mañana y en ayunas.</p>
        : since >= 7 ? <p className="weigh-reminder">⏰ Hace {since} días que no te pesas. ¡Toca pesarse!</p>
          : <p className="dim" style={{ fontSize: '0.9rem' }}>✅ Pesado hace {since === 0 ? 'nada (hoy)' : since === 1 ? '1 día' : `${since} días`}. Próximo pesaje en {7 - since} {7 - since === 1 ? 'día' : 'días'}.</p>}

      <form className="row" style={{ alignItems: 'end' }} onSubmit={async (e) => { e.preventDefault(); if (await call('/api/peso', 'POST', { date, weightKg: weight.replace(',', '.') })) { setWeight(''); setOk('Apuntado ✅'); } }}>
        <div className="field" style={{ minWidth: 0 }}><label htmlFor="w-date">Fecha</label><input id="w-date" type="date" className="input" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field" style={{ width: '7rem' }}><label htmlFor="w-kg">Peso (kg)</label><input id="w-kg" className="input num" inputMode="decimal" placeholder={last ? kg(last.weightKg) : '75,5'} value={weight} onChange={(e) => setWeight(e.target.value)} required /></div>
        <button className="btn btn-primary">Apuntar</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {ok && <p className="dim" role="status">{ok}</p>}

      {stats && (
        <div className="weight-stats">
          <div><span className="dim">Desde el principio</span><b className="num">{signed(stats.total)} kg</b></div>
          <div><span className="dim">Último mes</span><b className="num">{stats.month == null ? '—' : `${signed(stats.month)} kg`}</b></div>
          <div><span className="dim">Ritmo ({range})</span><b className="num">{stats.perWeek == null ? '—' : `${signed(stats.perWeek)} kg/sem`}</b></div>
          <div><span className="dim">Mín – máx ({range})</span><b className="num">{kg(stats.min)} – {kg(stats.max)}</b></div>
        </div>
      )}

      {list.length > 1 && (
        <>
          <div className="row" style={{ gap: '0.3rem' }} role="group" aria-label="Periodo">
            {(Object.keys(RANGES) as Range[]).map((r) => <button key={r} type="button" className={`btn btn-sm${range === r ? ' on' : ''}`} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>)}
          </div>
          {pts.length < 2 ? <p className="dim">En este periodo hay {pts.length === 1 ? 'un solo pesaje' : 'ningún pesaje'}. Elige un periodo más largo.</p> : (
            <svg viewBox={`0 0 ${W_} ${H}`} className="chart" role="img" aria-label={`Peso de ${kg(pts[0].weightKg)} a ${kg(pts[pts.length - 1].weightKg)} kg entre el ${short(pts[0].date)} y el ${short(pts[pts.length - 1].date)}`}>
              <defs><linearGradient id="w-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff8a3d" stopOpacity="0.35" /><stop offset="1" stopColor="#ff8a3d" stopOpacity="0" /></linearGradient></defs>
              {ticks.map((v) => <g key={v}><line x1={L} x2={W_ - R} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray="3 4" /><text x={L - 6} y={y(v) + 4} textAnchor="end" style={{ fontSize: 11 }}>{v}</text></g>)}
              <path d={area} fill="url(#w-fill)" />
              <path d={line(pts.map((w) => ({ date: w.date, v: w.weightKg })))} fill="none" stroke="#ff8a3d" strokeWidth="2.5" strokeLinejoin="round" />
              {pts.length >= 4 && <path d={line(trend)} fill="none" stroke="#7aa7ff" strokeWidth="2" strokeDasharray="6 5" />}
              {pts.map((w) => <circle key={w.id} cx={x(w.date)} cy={y(w.weightKg)} r="4" fill="#ff8a3d" stroke="var(--card)" strokeWidth="1.5"><title>{`${short(w.date)}: ${kg(w.weightKg)} kg`}</title></circle>)}
              <text x={L} y={H - 6} style={{ fontSize: 11 }}>{short(pts[0].date)}</text>
              <text x={W_ - R} y={H - 6} textAnchor="end" style={{ fontSize: 11 }}>{short(pts[pts.length - 1].date)}</text>
            </svg>
          )}
          {pts.length >= 4 && <p className="dim" style={{ fontSize: '0.8rem' }}><span style={{ color: '#ff8a3d' }}>━</span> pesajes · <span style={{ color: '#7aa7ff' }}>╌</span> tendencia (media de 3 semanas: quita el ruido de un día con más agua o comida)</p>}
        </>
      )}

      {list.length > 0 && (
        <details>
          <summary className="muted" style={{ cursor: 'pointer', fontSize: '0.9rem' }}>Ver registros ({list.length})</summary>
          <ul className="list" style={{ gap: 0, marginTop: '0.4rem' }}>
            {[...list].reverse().map((w, i, arr) => {
              const prev = arr[i + 1];
              return (
                <li key={w.id} className="row between" style={{ borderTop: '1px solid var(--line)', padding: '0.3rem 0', flexWrap: 'nowrap' }}>
                  <span>{short(w.date)} <span className="dim" style={{ fontSize: '0.8rem' }}>{w.date.slice(0, 4)}</span></span>
                  <span className="num">{kg(w.weightKg)} kg {prev && <span className="dim" style={{ fontSize: '0.8rem' }}>({signed(w.weightKg - prev.weightKg)})</span>}</span>
                  <button className="btn btn-ghost btn-icon" aria-label={`Borrar el peso del ${w.date}`} onClick={() => call(`/api/peso/${w.id}`, 'DELETE')}><IconTrash /></button>
                </li>
              );
            })}
          </ul>
        </details>
      )}
      <p className="dim" style={{ fontSize: '0.82rem' }}>Los rangos de fuerza y el dibujo del cuerpo usan tu último peso.</p>
    </section>
  );
}
