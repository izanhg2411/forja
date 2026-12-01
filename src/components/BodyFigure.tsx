import { Fragment } from 'react';
import type { BodyMuscle, MuscleRank } from '@/lib/strength';

/**
 * Cuerpo de frente y de espalda dibujado en SVG a partir de parámetros:
 *  - género: anchura de hombros, cintura y cadera
 *  - IMC (peso y altura): anchura general
 *  - altura: proporción vertical
 *  - fuerza media: volumen de los músculos
 * Cada músculo se pinta con el color de su rango.
 */

type P = [number, number];

/** Curva suave (Catmull-Rom → Bézier) que pasa por todos los puntos. */
function smooth(pts: P[], closed = false) {
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + (closed ? ' Z' : '');
}

export type BodyShape = { gender: string | null; heightCm: number | null; weightKg: number | null; strength: number | null };

function shape({ gender, heightCm, weightKg, strength }: BodyShape) {
  const h = heightCm ?? (gender === 'mujer' ? 164 : 176);
  const w = weightKg ?? (gender === 'mujer' ? 62 : 76);
  const bmi = w / (h / 100) ** 2;
  const fat = Math.max(-0.35, Math.min(0.7, (bmi - 22.5) / 9)); // <0 delgado, >0 más ancho
  const musc = Math.max(0, Math.min(1.2, strength ?? 0.3)); // 0..1,2
  const g = gender === 'mujer' ? 1 : gender === 'hombre' ? 0 : 0.5;
  return {
    sw: (44 - 7 * g) * (1 + 0.1 * fat) + 4 * musc, // medio ancho de hombros
    ww: (27 - 3 * g) * (1 + 0.28 * fat), // cintura
    hw: (30 + 6 * g) * (1 + 0.16 * fat), // cadera
    limb: (1 - 0.12 * g) * (1 + 0.18 * fat) + 0.18 * musc, // grosor de brazos y piernas
    musc,
    g,
    sy: Math.max(0.94, Math.min(1.05, h / 175)), // escala vertical
  };
}

const NO_DATA = '#2b2f35';

export function BodyFigure({ body, ranks, size = 'md' }: { body: BodyShape; ranks: MuscleRank[]; size?: 'sm' | 'md' }) {
  const s = shape(body);
  const color = (m: BodyMuscle) => ranks.find((r) => r.muscle === m)?.rank?.color ?? NO_DATA;
  const title = (m: BodyMuscle) => {
    const r = ranks.find((x) => x.muscle === m);
    return r?.rank ? `${m}: ${r.rank.label}${r.best ? ` (${r.best.name}, ${r.best.weight} kg × ${r.best.reps})` : ''}` : `${m}: sin datos`;
  };
  const { sw, ww, hw, limb, musc, g } = s;
  const L = (x: number) => x * limb;

  // contorno de la mitad derecha (x desde el centro); luego se refleja
  const half: P[] = [
    [8, 48], [9.5, 58], [sw - 8, 63], [sw + 4, 70], [sw + 4 + L(5), 92], [sw + 3 + L(6), 125], [sw + 3 + L(5), 152],
    [sw + 5 + L(5), 185], [sw + 6 + L(3), 220], [sw + 7 + L(3), 240], [sw + 2, 248], [sw - 1, 238], [sw - 1, 220],
    [sw - 4 + L(1), 185], [sw - 5, 152], [sw - 7, 118], [sw - 10, 100], [ww + 3, 120], [ww, 150], [hw, 182],
    [hw + L(1), 212], [hw - 8 + L(2), 268], [hw - 9 + L(3), 300], [hw - 15, 352], [hw - 12, 368], [hw - 20, 380],
    [7, 379], [8, 352], [5 + L(-1), 300], [6, 268], [3, 215], [0, 199],
  ];
  const outline = (side: 1 | -1) => half.map(([x, y]) => [100 + side * x, y] as P);
  const silhouette = smooth([...outline(1), ...outline(-1).reverse()], true);

  // un músculo a cada lado
  let k = 0;
  const pair = (render: (side: 1 | -1) => React.ReactNode) => <Fragment key={k++}>{render(1)}{render(-1)}</Fragment>;
  const ell = (m: BodyMuscle, cx: number, cy: number, rx: number, ry: number, rot = 0) => pair((side) => (
    <ellipse key={`${m}${cx}${cy}${side}`} cx={100 + side * cx} cy={cy} rx={rx} ry={ry} transform={rot ? `rotate(${side * rot} ${100 + side * cx} ${cy})` : undefined}
      fill={color(m)}><title>{title(m)}</title></ellipse>
  ));
  const poly = (m: BodyMuscle, pts: P[]) => pair((side) => (
    <path key={`${m}${pts[0]}${side}`} d={smooth(pts.map(([x, y]) => [100 + side * x, y] as P), true)} fill={color(m)}><title>{title(m)}</title></path>
  ));

  const m = 1 + 0.25 * musc; // volumen del músculo
  const view = (label: string, back: boolean) => (
    <g>
      <path d={silhouette} fill="#1a1d22" stroke="#3a3f47" strokeWidth="1.5" />
      <circle cx="100" cy="28" r="18" fill="#1a1d22" stroke="#3a3f47" strokeWidth="1.5" />
      <g opacity="0.92" stroke="#0e0f11" strokeWidth="1">
        {!back ? (
          <>
            {ell('Hombro', sw - 1, 80, 9 * m, 14, -15)}
            {poly('Pecho', g > 0.6
              ? [[2, 78], [sw - 9, 74], [sw - 9, 92], [sw - 16, 106], [4, 106]]
              : [[2, 74], [sw - 7, 71], [sw - 8, 88], [sw - 14, 102], [3, 104]])}
            {ell('Bíceps', sw + 3 + L(2.5), 118, 6.5 * m * limb, 19)}
            {ell('Antebrazo', sw + 4 + L(3), 186, 5.5 * limb, 24, -4)}
            {[0, 1, 2].map((row) => pair((side) => (
              <rect key={`abs${row}${side}`} x={side === 1 ? 101.5 : 98.5 - 10 * m} y={112 + row * 16} width={10 * m} height={13} rx="4" fill={color('Core')}><title>{title('Core')}</title></rect>
            )))}
            {ell('Core', ww - 2, 140, 4, 15, 8)}
            {ell('Cuádriceps', hw * 0.52 + L(1), 232, 12.5 * m * limb, 38, -4)}
            {ell('Aductores', 7, 218, 5 * limb, 17, 10)}
            {ell('Gemelo', hw - 12 + L(1), 308, 5.5 * limb, 20)}
          </>
        ) : (
          <>
            <path d={smooth([[100, 52], [100 + sw - 8, 66], [100 + 12, 96], [100, 112], [100 - 12, 96], [100 - sw + 8, 66]], true)} fill={color('Hombro')}><title>{title('Hombro')}</title></path>
            {ell('Hombro', sw - 1, 80, 9 * m, 13, 15)}
            {poly('Espalda', [[6, 96], [sw - 8, 86], [sw - 11, 112], [ww + 2, 142], [6, 140]])}
            {ell('Espalda', 6, 160, 5.5, 12)}
            {ell('Tríceps', sw + 3 + L(2.5), 118, 6.5 * m * limb, 20)}
            {ell('Antebrazo', sw + 4 + L(3), 186, 5.5 * limb, 24, 4)}
            {ell('Glúteo', hw * 0.47, 192, 15 * (1 + 0.15 * g), 15)}
            {ell('Femoral', hw * 0.5 + L(1), 238, 11 * m * limb, 32, -3)}
            {ell('Gemelo', hw - 12 + L(1), 302, 7.5 * m * limb, 23)}
          </>
        )}
      </g>
    </g>
  );

  const label = ranks.filter((r) => r.rank).map((r) => `${r.muscle}: ${r.rank!.label}`).join(', ') || 'sin datos de fuerza todavía';
  return (
    <svg viewBox="0 0 420 418" className="body-figure" style={{ width: '100%', maxWidth: size === 'sm' ? 260 : 420, height: 'auto', display: 'block', margin: '0 auto' }}
      role="img" aria-label={`Cuerpo con el rango de cada músculo: ${label}`}>
      <g transform={`translate(0 ${400 * (1 - s.sy)}) scale(1 ${s.sy})`}>{view('Frente', false)}</g>
      <g transform={`translate(220 ${400 * (1 - s.sy)}) scale(1 ${s.sy})`}>{view('Espalda', true)}</g>
      <text x="100" y="414" textAnchor="middle" style={{ fill: 'var(--dim)', fontSize: 12 }}>Frente</text>
      <text x="320" y="414" textAnchor="middle" style={{ fill: 'var(--dim)', fontSize: 12 }}>Espalda</text>
    </svg>
  );
}
