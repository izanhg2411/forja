import Link from 'next/link';
import { bigKg, dayMonth } from '@/lib/format';
import { scoreColor } from './ReviewCard';

type W = { id: number; date: string; title: string; setCount: number; volume: number; exerciseNames: string[]; score?: number | null };

export function WorkoutList({ workouts }: { workouts: W[] }) {
  return (
    <ul className="list">
      {workouts.map((w) => {
        const { day, month } = dayMonth(w.date);
        return (
          <li key={w.id}>
            <Link href={`/entrenar/${w.id}`} className="card workout-item">
              <span className="date-chip"><span className="num d">{day}</span><br /><span className="m">{month}</span></span>
              <span style={{ minWidth: 0 }}>
                <strong>{w.title || 'Entrenamiento'}</strong>
                <span className="muted" style={{ display: 'block', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {w.exerciseNames.length ? w.exerciseNames.join(' · ') : 'Sin series todavía'}
                </span>
              </span>
              <span style={{ textAlign: 'right', display: 'flex', gap: '0.7rem', alignItems: 'center' }}>
                {w.score != null && <span className="score-pill" style={{ background: scoreColor(w.score) }} title={`Nota: ${w.score}/10`} aria-label={`Nota ${w.score} de 10`}>{w.score}</span>}
                <span>
                <span className="num">{w.setCount}</span> <span className="dim" style={{ fontSize: '0.85rem' }}>series</span>
                <span className="dim" style={{ display: 'block', fontSize: '0.85rem' }}>{bigKg(w.volume)}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
