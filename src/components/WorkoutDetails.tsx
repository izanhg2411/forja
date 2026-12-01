import type { getWorkoutDetail } from '@/lib/data';
import { bigKg, kg, longDate } from '@/lib/format';
import { scoreColor } from './ReviewCard';

type Detail = Awaited<ReturnType<typeof getWorkoutDetail>>;
const rest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Entrenamientos desplegables con todas sus series: peso, reps, RPE, descanso y récords. */
export function WorkoutDetails({ details, openFirst = false }: { details: Detail[]; openFirst?: boolean }) {
  if (!details.length) return <div className="card empty"><p>Todavía no hay entrenamientos.</p></div>;
  return (
    <div className="stack" style={{ gap: '0.7rem' }}>
      {details.map(({ workout, groups, totals }, i) => (
        <details key={workout.id} className="card" open={openFirst && i === 0}>
          <summary style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <span><strong>{workout.title || 'Entrenamiento'}</strong> <span className="muted">· {longDate(workout.date)}</span></span>
            <span className="muted num" style={{ display: 'inline-flex', gap: '0.6rem', alignItems: 'center' }}>{totals.sets} series · {bigKg(totals.volume)}
              {workout.score != null && <span className="score-pill" style={{ background: scoreColor(workout.score), width: '1.8rem', height: '1.8rem', minWidth: 0 }} title={`Nota: ${workout.score}/10`}>{workout.score}</span>}</span>
          </summary>
          <div className="stack" style={{ gap: '0.9rem', marginTop: '0.9rem' }}>
            {groups.map((g) => (
              <div key={g.exerciseId}>
                <strong style={{ fontSize: '0.98rem' }}>{g.name}</strong>
                <table className="set-table" style={{ marginTop: '0.3rem' }}>
                  <thead><tr><th>#</th><th>Peso</th><th>Reps</th><th>RPE</th><th>Descanso</th></tr></thead>
                  <tbody>
                    {g.sets.map((s, k) => (
                      <tr key={s.id} className={s.isRecord ? 'record' : undefined}>
                        <td className="dim num">{k + 1}</td>
                        <td className="num">{s.weight > 0 ? `${kg(s.weight)} kg` : 'Corporal'} {s.isRecord && <span className="badge">PR</span>}</td>
                        <td className="num">{s.reps}</td>
                        <td className="muted">{s.rpe ?? '—'}</td>
                        <td className="muted num">{s.restSec != null ? rest(s.restSec) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            {groups.length === 0 && <p className="muted">Sin series.</p>}
            {workout.notes && <p className="muted" style={{ fontStyle: 'italic' }}>«{workout.notes}»</p>}
          </div>
        </details>
      ))}
    </div>
  );
}
