const DAY = 86400000;
const t = (d: string) => Date.parse(d + 'T12:00:00Z');

/** Días desde el último pesaje (null si nunca). Se pesa cada semana: a partir de 7 días toca. La lista va de más antiguo a más reciente. */
export function daysSinceWeighIn(list: { date: string }[], today: string) {
  return list.length ? Math.round((t(today) - t(list[list.length - 1].date)) / DAY) : null;
}
