import { warmup } from '@/lib/prgoals';

const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
type G = { name: string; equipment: string; weight: number; reps: number; status: string; auto: boolean; rank: null | { label: string; color: string; muscle: string }; note?: string };

/** Un intento de PR con su plan: aproximaciones, descansos y consejos para llegar caliente pero fresco. */
export function GoalPlan({ g, open = true }: { g: G; open?: boolean }) {
  const steps = warmup(g.weight, g.reps, g.equipment);
  const done = g.status === 'done';
  return (
    <details className="card goal-plan stack" open={open} style={{ borderColor: done ? 'var(--good)' : g.rank?.color ?? 'var(--accent)', gap: '0.5rem' }}>
      <summary style={{ cursor: 'pointer', listStyle: 'none' }}>
        <span className="eyebrow" style={{ display: 'block' }}>{done ? '✅ PR conseguido' : `🎯 Intento de PR${g.auto ? ' · automático' : ''}`}</span>
        <strong style={{ fontSize: '1.15rem' }}>{g.name}: <span className="num">{kg(g.weight)} kg × {g.reps}</span></strong>
        {g.rank && <span className="dim" style={{ display: 'block', fontSize: '0.88rem' }}>Te sube a <b style={{ color: g.rank.color }}>{g.rank.label}</b> en {g.rank.muscle.toLowerCase()}</span>}
        {!g.rank && g.note && <span className="dim" style={{ display: 'block', fontSize: '0.88rem' }}>{g.note}</span>}
      </summary>
      {!done && <>
        <p style={{ fontWeight: 700, marginTop: '0.4rem' }}>Aproximación</p>
        <ol className="warmup" style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '0.2rem' }}>
          {steps.map((s, i) => <li key={i}><span className="num">{kg(s.weight)} kg × {s.reps}</span>{s.label && <span className="dim"> ({s.label})</span>}</li>)}
          <li style={{ fontWeight: 800, color: 'var(--accent)' }}><span className="num">{kg(g.weight)} kg × {g.reps}</span> 🎯 el intento{g.reps >= 6 && ' (tu primera serie efectiva)'}</li>
          {g.reps >= 6 && <li className="dim">Después, el resto de tus series con tu peso habitual.</li>}
        </ol>
        <ul className="dim" style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
          <li>{g.reps >= 6 ? 'Las aproximaciones, ligeras y lejos del fallo. Descansa 2–3 min antes del intento.' : 'Descansa 1–2 min entre aproximaciones y 3–5 min antes del intento.'}</li>
          <li>Hazlo como primer ejercicio del día, antes del resto de la rutina.</li>
          {/banca|press|sentadilla/i.test(g.name) && <li>Con barras de seguridad o alguien que te asista.</li>}
        </ul>
      </>}
    </details>
  );
}
