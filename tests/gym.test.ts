import { describe, expect, it } from 'vitest';
import { gymKey } from '../src/lib/gym';

describe('gymKey', () => {
  it('trata como el mismo gimnasio mayúsculas y espacios de más', () => {
    expect(gymKey('  McFit   Bilbao ')).toBe(gymKey('mcfit bilbao'));
    expect(gymKey('McFit Bilbao')).not.toBe(gymKey('McFit Barakaldo'));
  });
});

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { gymNames, gymRanking } from '../src/lib/gym';

describe('ranking de tu gym', () => {
  let db: DB; const id: Record<string, string> = {};
  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    for (const [n, isPrivate, gym] of [['yo', true, 'Fitness Park'], ['amigo', true, 'fitness  park '], ['extraño', true, 'Fitness Park'], ['publico', false, 'FITNESS PARK'], ['otro', false, 'McFit']] as const)
      id[n] = (await db.insert(schema.users).values({ name: n, email: `${n}@x.es`, passwordHash: 'x', isPrivate, gym }).returning())[0].id;
    await db.insert(schema.follows).values({ followerId: id.yo, followingId: id.amigo, status: 'accepted' });
  });
  it('salen tú, las públicas del gym y las privadas que sigues; no las privadas que no sigues', async () => {
    const names = (await gymRanking(db, id.yo)).members.map((m) => m.name).sort();
    expect(names).toEqual(['amigo', 'publico', 'yo']);
  });
  it('agrupa los gimnasios escritos de distinta forma y cuenta cuánta gente hay', async () => {
    const fp = (await gymNames(db)).find((g) => gymKey(g.name) === 'fitness park');
    expect(fp?.count).toBe(4);
  });
});
