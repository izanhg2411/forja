import type { WorkoutReview } from '@/db/schema';

export function scoreColor(score: number) {
  return score >= 8 ? '#63d39a' : score >= 6 ? '#ff8a3d' : score >= 4 ? '#f5c542' : '#ff6b6b';
}

/** Nota del 1 al 10 con su desglose, lo que ha ido bien y lo que ha faltado. */
export function ReviewCard({ review }: { review: WorkoutReview }) {
  const c = scoreColor(review.score);
  const R = 40, C = 2 * Math.PI * R;
  return (
    <section className="card stack review-card" style={{ borderColor: c + '88' }} aria-labelledby="nota" role="status">
      <div className="row" style={{ gap: '1.1rem', flexWrap: 'nowrap' }}>
        <svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true" style={{ flex: 'none' }}>
          <circle cx="50" cy="50" r={R} fill="none" stroke="#2b2f35" strokeWidth="9" />
          <circle cx="50" cy="50" r={R} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" strokeDasharray={C}
            strokeDashoffset={C * (1 - review.score / 10)} transform="rotate(-90 50 50)" />
          <text x="50" y="58" textAnchor="middle" style={{ fill: '#f1efe9', fontSize: 30, fontWeight: 800, fontFamily: 'var(--display)' }}>{review.score}</text>
        </svg>
        <div className="stack" style={{ gap: '0.3rem' }}>
          <p className="eyebrow" id="nota">Nota del entrenamiento</p>
          <h2 style={{ fontSize: '1.45rem' }}>{review.headline}</h2>
          <p className="muted" style={{ fontSize: '0.9rem' }}><span className="num" style={{ color: c }}>{review.score}</span>/10</p>
        </div>
      </div>
      <div className="stack" style={{ gap: '0.4rem' }}>
        {review.parts.map((p) => (
          <div key={p.label} className="bar-row" style={{ gridTemplateColumns: '11rem 1fr 3.2rem' }}>
            <span style={{ fontSize: '0.85rem' }}>{p.label}</span>
            <span className="bar-track"><span className="bar-fill" style={{ display: 'block', width: `${(p.points / p.max) * 100}%`, background: c }} /></span>
            <span className="num dim" style={{ textAlign: 'right', fontSize: '0.85rem' }}>{String(p.points).replace('.', ',')}/{p.max}</span>
          </div>
        ))}
      </div>
      {review.good.length > 0 && (
        <div><p style={{ fontWeight: 700, color: 'var(--good)' }}>Lo que ha ido bien</p>
          <ul className="review-list">{review.good.map((g) => <li key={g}>{g}</li>)}</ul></div>
      )}
      {review.missing.length > 0 && (
        <div><p style={{ fontWeight: 700, color: 'var(--accent)' }}>Lo que ha faltado</p>
          <ul className="review-list">{review.missing.map((g) => <li key={g}>{g}</li>)}</ul></div>
      )}
      <p className="dim" style={{ fontSize: '0.8rem' }}>Se calcula con las series del plan, tu progreso frente a la última vez, los objetivos de hoy y los récords.</p>
    </section>
  );
}
