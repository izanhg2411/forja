import { describe, expect, it } from 'vitest';
import { daysSinceWeighIn } from '@/lib/weigh';

describe('daysSinceWeighIn', () => {
  it('null si nunca se ha pesado', () => expect(daysSinceWeighIn([], '2026-12-03')).toBeNull());
  it('cuenta los días desde el último pesaje', () => {
    expect(daysSinceWeighIn([{ date: '2026-11-01' }, { date: '2026-11-26' }], '2026-12-03')).toBe(7);
    expect(daysSinceWeighIn([{ date: '2026-12-03' }], '2026-12-03')).toBe(0);
  });
});
