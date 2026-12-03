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

const NO_DATA = '#353a42';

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

  // un músculo a cada lado: color del rango + sombreado para dar volumen
  let k = 0;
  const X = (side: 1 | -1, pts: P[]) => pts.map(([x, y]) => [100 + side * x, y] as P);
  const mus = (m: BodyMuscle, pts: P[]) => (
    <Fragment key={k++}>
      {([1, -1] as const).map((side) => {
        const d = smooth(X(side, pts), true);
        return (
          <g key={side} className="bf-muscle">
            <title>{title(m)}</title>
            <path d={d} fill={color(m)} stroke="#08090b" strokeWidth="0.9" strokeLinejoin="round" />
            <path d={d} fill={side === 1 ? 'url(#bf-shade-r)' : 'url(#bf-shade-l)'} pointerEvents="none" />
          </g>
        );
      })}
    </Fragment>
  );
  // líneas de separación entre cabezas del músculo (fibras/definición)
  const line = (pts: P[], o = 0.45, w = 0.9) => (
    <Fragment key={k++}>
      {([1, -1] as const).map((side) => <path key={side} d={smooth(X(side, pts))} fill="none" stroke="#08090b" strokeOpacity={o} strokeWidth={w} strokeLinecap="round" pointerEvents="none" />)}
    </Fragment>
  );

  const m = 1 + 0.25 * musc; // volumen del músculo
  const A = (x: number) => x * m; // ensanchar con el volumen
  const view = (back: boolean) => (
    <g>
      {/* silueta */}
      <path d={silhouette} fill="url(#bf-skin)" stroke="#454b55" strokeWidth="1.2" />
      <path d={smooth([[92, 40], [93, 58], [100, 62], [107, 58], [108, 40]])} fill="url(#bf-skin)" stroke="#454b55" strokeWidth="1.2" />
      <ellipse cx="100" cy="27" rx="15.5" ry="19" fill="url(#bf-skin)" stroke="#454b55" strokeWidth="1.2" />
      {!back ? (
        <g>
          {/* oblicuos y abdomen */}
          {mus('Core', [[15, 104], [sw - 16, 104], [ww + 2, 126], [ww, 150], [ww + 2, 168], [17, 176], [14, 150], [13, 124]])}
          {line([[ww - 2, 118], [ww - 6, 128]], 0.4)}{line([[ww - 2, 134], [ww - 6, 144]], 0.4)}{line([[ww - 1, 150], [ww - 5, 160]], 0.4)}
          {[0, 1, 2].map((row) => mus('Core', [[2, 109 + row * 17], [A(10.5), 108 + row * 17], [A(11.5), 115 + row * 17], [A(10.5), 122.5 + row * 17], [2, 122.5 + row * 17]]))}
          {mus('Core', [[2, 160], [A(10), 160], [A(8), 178], [4, 190], [2, 188]])}
          {/* pecho: dos haces y la línea inferior */}
          {mus('Pecho', g > 0.6
            ? [[2.5, 76], [sw - 12, 70], [sw - 6, 77], [sw - 8, 92], [sw - 16, 104], [sw - 26, 108], [3, 104], [2, 90]]
            : [[2.5, 72], [sw - 12, 67], [sw - 5, 75], [sw - 7, 88], [sw - 13, 99], [sw - 24, 104], [3, 101], [2, 86]])}
          {line([[4, 79], [sw - 16, 74], [sw - 8, 79]], 0.35, 0.8)}
          {line([[6, 92], [sw - 18, 90], [sw - 9, 84]], 0.25, 0.7)}
          {/* deltoides: anterior y lateral */}
          {mus('Hombro', [[sw - 11, 68], [sw - 2, 63.5], [sw + 4, 69], [sw + 3 + L(5), 86], [sw + 1 + L(3), 103], [sw - 4, 99], [sw - 8, 86]])}
          {line([[sw - 1, 68], [sw + L(2), 86], [sw - 1 + L(1), 100]], 0.35)}
          {/* bíceps: dos cabezas */}
          {mus('Bíceps', [[sw - 6, 104], [sw - 1, 99], [sw + 2 + L(4), 104], [sw + 3 + L(5), 122], [sw + 1 + L(4), 142], [sw - 2, 148], [sw - 6, 138], [sw - 7, 120]])}
          {line([[sw - 2 + L(1), 106], [sw - 1 + L(1.5), 125], [sw - 2 + L(1), 143]], 0.4)}
          {/* antebrazo */}
          {mus('Antebrazo', [[sw - 4, 154], [sw + 1 + L(3), 151], [sw + 5 + L(5), 168], [sw + 6 + L(4), 192], [sw + 5 + L(2), 218], [sw + 1, 222], [sw - 2, 205], [sw - 4 + L(1), 180]])}
          {line([[sw + 1 + L(2), 156], [sw + 2 + L(2), 185], [sw + 3 + L(1), 214]], 0.35)}
          {/* aductores */}
          {mus('Aductores', [[3, 205], [15, 199], [14, 214], [11, 236], [7, 252], [4, 238]])}
          {/* cuádriceps: vasto externo, recto femoral y vasto interno (la gota de la rodilla) */}
          {mus('Cuádriceps', [[17, 198], [hw - 3, 190], [hw + L(1), 210], [hw - 1 + L(2), 240], [hw - 6 + L(2), 264], [hw - 13, 280], [17, 280], [11, 262], [12, 236], [14, 214]])}
          {line([[hw * 0.62, 200], [hw * 0.68 + L(1), 235], [hw * 0.62, 268]], 0.45)}
          {line([[hw * 0.86, 206], [hw - 2 + L(1), 238], [hw - 5 + L(1), 262]], 0.3)}
          {mus('Cuádriceps', [[12, 250], [17, 254], [20, 268], [17, 281], [11, 277], [9.5, 263]])}
          {/* rodilla */}
          {line([[12, 288], [hw * 0.55, 292], [hw - 10, 288]], 0.25, 0.8)}
          {/* gemelo visto de frente (cabeza interna y externa) */}
          {mus('Gemelo', [[hw - 15, 296], [hw - 9 + L(3), 300], [hw - 9 + L(2), 320], [hw - 14, 342], [hw - 17, 330], [hw - 18, 310]])}
          {mus('Gemelo', [[6, 297], [10.5, 300], [11, 320], [8, 334], [5.5, 318]])}
        </g>
      ) : (
        <g>
          {/* dorsales (la V) */}
          {mus('Espalda', [[sw - 12, 84], [sw - 7, 94], [sw - 10, 114], [ww + 3, 136], [ww, 152], [11, 160], [5, 132], [10, 104]])}
          {line([[sw - 10, 100], [ww + 2, 128], [ww - 2, 148]], 0.3)}
          {/* lumbares */}
          {mus('Espalda', [[1.8, 128], [7.5, 128], [10, 150], [9, 172], [2, 178]])}
          {/* trapecio (la cometa del centro) */}
          {mus('Hombro', [[1.5, 50], [9, 54], [sw - 9, 64], [sw - 14, 72], [18, 86], [10, 104], [1.5, 124]])}
          {/* infraespinoso / redondo sobre la escápula */}
          {mus('Espalda', [[17, 80], [sw - 13, 73], [sw - 8, 80], [sw - 10, 92], [18, 96]])}
          {line([[20, 88], [sw - 10, 84]], 0.35)}
          {/* deltoides posterior */}
          {mus('Hombro', [[sw - 12, 70], [sw - 2, 63.5], [sw + 4, 69], [sw + 3 + L(5), 86], [sw + 1 + L(3), 101], [sw - 4, 97], [sw - 8, 82]])}
          {/* tríceps: herradura */}
          {mus('Tríceps', [[sw - 6, 104], [sw - 1, 98], [sw + 2 + L(4), 103], [sw + 3 + L(5), 120], [sw + 2 + L(4), 140], [sw - 2, 148], [sw - 6, 138], [sw - 7, 118]])}
          {line([[sw - 3, 108], [sw - 1 + L(1), 126], [sw + 2 + L(2), 136]], 0.4)}
          {line([[sw - 4, 132], [sw + L(1.5), 140], [sw + 2 + L(3), 132]], 0.35)}
          {/* antebrazo */}
          {mus('Antebrazo', [[sw - 4, 154], [sw + 1 + L(3), 151], [sw + 5 + L(5), 168], [sw + 6 + L(4), 192], [sw + 5 + L(2), 218], [sw + 1, 222], [sw - 2, 205], [sw - 4 + L(1), 180]])}
          {/* glúteos */}
          {mus('Glúteo', [[2, 178], [hw - 8, 172], [hw + L(1) - 1, 188], [hw - 1, 206], [hw - 10, 215], [12, 216], [2, 210]])}
          {line([[6, 196], [hw * 0.6, 204], [hw - 4, 196]], 0.25)}
          {/* femoral: bíceps femoral y semitendinoso */}
          {mus('Femoral', [[4, 220], [hw - 5, 217], [hw + L(1) - 1, 230], [hw - 3 + L(2), 256], [hw - 9, 278], [13, 280], [8, 262], [5, 240]])}
          {line([[hw * 0.52, 222], [hw * 0.55 + L(1), 250], [hw * 0.5, 276]], 0.45)}
          {/* gemelos: dos cabezas */}
          {mus('Gemelo', [[7, 292], [hw * 0.5, 288], [hw - 8 + L(3), 300], [hw - 10 + L(2), 322], [hw - 15, 340], [10, 338], [6, 318]])}
          {line([[hw * 0.5, 292], [hw * 0.5, 318], [hw * 0.48, 338]], 0.45)}
          {line([[11, 340], [hw * 0.5, 352], [hw - 14, 342]], 0.25, 0.8)}
        </g>
      )}
    </g>
  );

  const label = ranks.filter((r) => r.rank).map((r) => `${r.muscle}: ${r.rank!.label}`).join(', ') || 'sin datos de fuerza todavía';
  return (
    <svg viewBox="0 0 420 418" className="body-figure" style={{ width: '100%', maxWidth: size === 'sm' ? 260 : 420, height: 'auto', display: 'block', margin: '0 auto' }}
      role="img" aria-label={`Cuerpo con el rango de cada músculo: ${label}`}>
      <defs>
        <linearGradient id="bf-skin" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#15181c" /><stop offset="0.5" stopColor="#23272e" /><stop offset="1" stopColor="#15181c" />
        </linearGradient>
        {/* luz arriba y hacia dentro, sombra en el borde: da volumen a cada músculo */}
        <radialGradient id="bf-shade-r" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.04" /><stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
        <radialGradient id="bf-shade-l" cx="0.62" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.04" /><stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
      </defs>
      <g transform={`translate(0 ${400 * (1 - s.sy)}) scale(1 ${s.sy})`}>{view(false)}</g>
      <g transform={`translate(220 ${400 * (1 - s.sy)}) scale(1 ${s.sy})`}>{view(true)}</g>
      <text x="100" y="414" textAnchor="middle" style={{ fill: 'var(--dim)', fontSize: 12 }}>Frente</text>
      <text x="320" y="414" textAnchor="middle" style={{ fill: 'var(--dim)', fontSize: 12 }}>Espalda</text>
    </svg>
  );
}
