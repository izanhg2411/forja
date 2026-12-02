import Link from 'next/link';
import type { RankUp } from '@/lib/coach';
import { AddPrGoal } from './PrGoals';

const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
const day = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** La próxima subida de rango con fecha: lo que nos diferencia, bien a la vista. */
export function NextRankUp({ ups, today }: { ups: RankUp[]; today: string }) {
  const up = ups.find((u) => u.eta) ?? ups[0];
  if (!up) return null;
  const left = up.eta ? daysBetween(today, up.eta) : null;
  return (
    <div className="card next-rankup stack" style={{ borderColor: up.to.color, gap: '0.35rem' }}>
      <span className="eyebrow">🎯 Tu próxima subida</span>
      <strong style={{ fontFamily: 'var(--display)', fontSize: '1.7rem', textTransform: 'uppercase', color: up.to.color, lineHeight: 1.05 }}>
        {up.to.label} en {up.muscle.toLowerCase()}
      </strong>
      <span>{up.exercise}: <b className="num">{kg(up.target.weight)} kg × {up.target.reps}</b>{up.missingKg > 0 && <span className="dim"> · te faltan {kg(up.missingKg)} kg</span>}</span>
      {up.eta && left != null
        ? <span style={{ color: '#ffd23f', fontWeight: 700 }}>📅 Hacia el {day(up.eta)} · {left <= 0 ? '¡ya te toca!' : left === 1 ? 'mañana' : `en ${left} días`}</span>
        : <span className="dim">Entrena este ejercicio unas semanas más y te diré la fecha.</span>}
      <div className="row" style={{ gap: '0.6rem', marginTop: '0.3rem' }}>
        <AddPrGoal exerciseId={up.exerciseId} weight={up.target.weight} reps={up.target.reps} after={up.eta} />
        <Link href="/coach" className="btn btn-sm">Ver tu coach →</Link>
      </div>
    </div>
  );
}
