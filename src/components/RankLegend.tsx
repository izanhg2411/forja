import { RANKS, type MuscleRank } from '@/lib/strength';
import { kg } from '@/lib/format';
import { RankPick } from './RankPick';

export function RankChip({ label, color }: { label: string; color: string }) {
  return <span className="rank-chip" style={{ background: color + '26', color, borderColor: color + '66' }}>{label}</span>;
}

/** Lista de músculos con su rango y la marca que lo da (también sirve en el móvil, donde no hay «hover»). */
export function RankLegend({ ranks, editable = false }: { ranks: MuscleRank[]; editable?: boolean }) {
  const withData = ranks.filter((r) => r.rank);
  return (
    <div className="stack" style={{ gap: '0.8rem' }}>
      {withData.length > 0 ? (
        <ul className="rank-list">
          {[...withData].sort((a, b) => (b.level ?? 0) - (a.level ?? 0)).map((r) => (
            <li key={r.muscle}>
              <span>{r.muscle}</span>
              <RankChip label={r.rank!.label} color={r.rank!.color} />
              <span className="dim" style={{ fontSize: '0.8rem' }}>
                {r.best ? `${r.chosen === 'yo' ? '⭐ ' : ''}${r.best.name} · ${r.best.weight > 0 ? `${kg(r.best.weight)} kg × ` : ''}${r.best.reps}` : ''}
                {editable && <RankPick r={r} />}
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="muted">Cuando registre series con peso, aquí aparecerá el rango de cada músculo.</p>}
      <div className="row" style={{ gap: '0.3rem' }} aria-label="Escala de rangos">
        {RANKS.map((r) => <RankChip key={r.key} label={r.label} color={r.color} />)}
      </div>
      {editable && withData.length > 0 && <p className="dim" style={{ fontSize: '0.8rem' }}>Toca el desplegable de cada músculo para elegir qué marca te representa (⭐). Por defecto sale tu mejor marca con peso libre: las máquinas cambian mucho de un gimnasio a otro.</p>}
      {ranks.some((r) => !r.rank) && withData.length > 0 && (
        <p className="dim" style={{ fontSize: '0.8rem' }}>Sin datos: {ranks.filter((r) => !r.rank).map((r) => r.muscle.toLowerCase()).join(', ')}.</p>
      )}
    </div>
  );
}
