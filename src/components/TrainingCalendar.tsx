import { shiftDate } from '@/lib/data';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Calendario de los últimos 6 meses: cada cuadrado es un día; naranja = entrenó. */
export function TrainingCalendar({ days, today, restWeekdays }: { days: string[]; today: string; restWeekdays: Set<number> }) {
  const trained = new Set(days);
  const weeks = 26;
  const dow = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7; // lunes = 0
  const start = shiftDate(today, -dow - 7 * (weeks - 1));
  const cell = 13, gap = 3;
  const cells: React.ReactNode[] = [];
  const labels: React.ReactNode[] = [];
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = shiftDate(start, w * 7 + d);
      if (date > today) continue;
      const did = trained.has(date);
      const rest = restWeekdays.has(d + 1);
      cells.push(
        <rect key={date} x={24 + w * (cell + gap)} y={16 + d * (cell + gap)} width={cell} height={cell} rx="3"
          fill={did ? '#ff8a3d' : rest ? '#191b1f' : '#24272d'} stroke={date === today ? '#f1efe9' : 'none'} strokeWidth="1.5">
          <title>{`${date}${did ? ': entrenó' : rest ? ': descanso' : ''}`}</title>
        </rect>,
      );
      const m = Number(date.slice(5, 7)) - 1;
      if (d === 0 && m !== lastMonth) {
        lastMonth = m;
        labels.push(<text key={`m${date}`} x={24 + w * (cell + gap)} y="10" style={{ fontSize: 10 }}>{MONTHS[m]}</text>);
      }
    }
  }
  const count = days.filter((d) => d >= start && d <= today).length;
  return (
    <div className="stack" style={{ gap: '0.4rem' }}>
      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${24 + weeks * (cell + gap)} ${16 + 7 * (cell + gap)}`} className="chart" style={{ minWidth: 380 }} role="img"
          aria-label={`${count} días entrenados en los últimos 6 meses`}>
          {labels}
          {['L', 'X', 'V'].map((l, i) => <text key={l} x="4" y={16 + [0, 2, 4][i] * (cell + gap) + 10} style={{ fontSize: 10 }}>{l}</text>)}
          {cells}
        </svg>
      </div>
      <p className="dim" style={{ fontSize: '0.82rem' }}><span className="num" style={{ color: 'var(--accent)' }}>{count}</span> días entrenados en 6 meses · los cuadros más oscuros son sus días de descanso</p>
    </div>
  );
}
