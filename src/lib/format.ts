const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function dayMonth(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return { day: d, month: MONTHS[m - 1] };
}

export function longDate(iso: string) {
  const d = new Date(iso + 'T12:00:00Z');
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]}. ${d.getUTCFullYear()}`.replace('.', '');
}

// 'always' para que 3.632 lleve punto de miles (en es-ES por defecto solo se agrupa a partir de 10.000)
const KG = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions);
const T = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export function kg(n: number) {
  return KG.format(n);
}

export function bigKg(n: number) {
  if (n >= 10000) return T.format(n / 1000) + ' t';
  return kg(n) + ' kg';
}

const SHORT_DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export function shortDate(iso: string) {
  const d = new Date(iso + 'T12:00:00Z');
  return `${SHORT_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;
}
