'use client';
import { useEffect, useRef, useState } from 'react';
import type { ProgressPoint } from '@/lib/calc';
import { dayMonth, kg } from '@/lib/format';

/** Gráfica de línea en SVG del 1RM estimado por día. Sin librerías: escala, rejilla y puntos a mano. */
export function ProgressChart({ points, metric }: { points: ProgressPoint[]; metric: 'bestE1rm' | 'topWeight' | 'volume' }) {
  // se dibuja al ancho real del contenedor para que los textos tengan siempre el mismo tamaño
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = Math.round(Math.min(320, Math.max(220, W * 0.42))), L = 44, R = 14, T = 16, B = 30;
  const vals = points.map((p) => p[metric]);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  // eje con números redondos: paso de 1, 2, 2,5 o 5 × potencia de 10
  const raw = Math.max((hi - lo) / 3, hi * 0.03, 0.5);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const stepV = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const min = Math.max(0, Math.floor(lo / stepV) * stepV - (lo % stepV === 0 ? stepV : 0));
  const max = Math.ceil(hi / stepV) * stepV + (hi % stepV === 0 ? stepV : 0);
  const x = (i: number) => L + (points.length === 1 ? (W - L - R) / 2 : (i / (points.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const ticks = Array.from({ length: Math.round((max - min) / stepV) + 1 }, (_, i) => min + stepV * i);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[metric]).toFixed(1)}`).join(' ');
  const labelEvery = Math.ceil(points.length / Math.max(2, Math.floor(W / 110)));
  const bestIdx = vals.indexOf(hi);
  const unit = metric === 'volume' ? 'kg de volumen' : 'kg';

  return (
    <div ref={ref}>
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img"
      aria-label={`Evolución: de ${kg(vals[0])} a ${kg(vals.at(-1)!)} ${unit} en ${points.length} sesiones; máximo ${kg(hi)}.`}>
      <defs>
        <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ff8a3d" stopOpacity=".28" />
          <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="grid">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">{kg(t)}</text>
          </g>
        ))}
      </g>
      {points.length > 1 && <path d={`${line} L${x(points.length - 1)},${H - B} L${x(0)},${H - B} Z`} fill="url(#area)" />}
      <path d={line} fill="none" stroke="#ff8a3d" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={p.date}>
          <circle cx={x(i)} cy={y(p[metric])} r={i === bestIdx ? 5.5 : 3.5} fill={i === bestIdx ? '#ff8a3d' : '#0e0f11'} stroke="#ff8a3d" strokeWidth="2">
            <title>{`${p.date}: ${kg(p[metric])} ${unit}`}</title>
          </circle>
          {(i % labelEvery === 0 || i === points.length - 1) && (() => { const d = dayMonth(p.date); return <text x={x(i)} y={H - 8} textAnchor={points.length > 1 && i === points.length - 1 ? 'end' : i === 0 && points.length > 1 ? 'start' : 'middle'}>{d.day} {d.month}</text>; })()}
        </g>
      ))}
    </svg>
    </div>
  );
}
