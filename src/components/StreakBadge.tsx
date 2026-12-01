import type { Streak } from '@/lib/streak';

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const dayName = (iso: string) => DAYS[new Date(iso + 'T12:00:00Z').getUTCDay()];

/** Texto corto del estado de la racha, para el panel y los perfiles. */
export function streakMessage(s: Streak, you = true, today?: string) {
  const v = you ? { train: 'Hoy te toca entrenar', risk: 'Racha en riesgo' } : { train: 'Hoy le toca entrenar', risk: 'Racha en riesgo' };
  switch (s.status) {
    case 'no_routine': return you ? 'Guarda tu rutina para empezar una racha' : 'Sin rutina guardada';
    case 'none': return you ? 'Entrena para empezar una racha' : 'Sin racha ahora mismo';
    case 'train_today': return `${v.train} para mantenerla`;
    case 'at_risk': {
      const n = s.debts.length;
      const owe = n === 1 ? 'falta compensar 1 día' : `faltan ${n} días por compensar`;
      if (!s.nextRestDay) return `${v.risk}: ${owe}`;
      const when = s.nextRestDay === today ? 'hoy' : `el ${dayName(s.nextRestDay)}`;
      return `${v.risk}: ${owe} · ${you ? 'entrena' : 'tiene que entrenar'} ${when}, ${you ? 'tu' : 'su'} día de descanso`;
    }
    default: return you ? '¡Al día!' : 'Al día';
  }
}

export function StreakBadge({ s, size = 'md' }: { s: Streak; size?: 'sm' | 'md' }) {
  const hot = s.current > 0;
  const color = s.status === 'at_risk' ? 'var(--bad)' : hot ? 'var(--accent)' : 'var(--dim)';
  return (
    <span className="num" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color, fontSize: size === 'sm' ? '0.95rem' : '1.1rem' }}
      title={`Racha de ${s.current} días · mejor: ${s.best}`}>
      <svg viewBox="0 0 24 24" width={size === 'sm' ? 16 : 20} height={size === 'sm' ? 16 : 20} fill={hot ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 2c1 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5-.2 2 .8 3.2 2 3.5C11 9 11 5 12 2Z" />
      </svg>
      {s.current} {s.current === 1 ? 'día' : 'días'}
    </span>
  );
}

export function OnlineDot({ online, label }: { online: boolean; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', color: online ? 'var(--good)' : 'var(--dim)' }}>
      <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', background: online ? 'var(--good)' : 'var(--line)', boxShadow: online ? '0 0 0 3px rgba(99,211,154,.2)' : undefined }} />
      {label}
    </span>
  );
}
