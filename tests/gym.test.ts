import { describe, expect, it } from 'vitest';
import { gymKey } from '../src/lib/gym';

describe('gymKey', () => {
  it('trata como el mismo gimnasio mayúsculas y espacios de más', () => {
    expect(gymKey('  McFit   Bilbao ')).toBe(gymKey('mcfit bilbao'));
    expect(gymKey('McFit Bilbao')).not.toBe(gymKey('McFit Barakaldo'));
  });
});
