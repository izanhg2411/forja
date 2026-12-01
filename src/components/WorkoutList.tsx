import Link from 'next/link';
import { bigKg, dayMonth } from '@/lib/format';

type W = { id: number; date: string; title: string; setCount: number; volume: number; exerciseNames: string[] };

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
              <span style={{ textAlign: 'right' }}>
                <span className="num">{w.setCount}</span> <span className="dim" style={{ fontSize: '0.85rem' }}>series</span>
                <span className="dim" style={{ display: 'block', fontSize: '0.85rem' }}>{bigKg(w.volume)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
