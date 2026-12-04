import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { updateProfile } from '@/lib/body';
import { searchUsers } from '@/lib/social';
import { usernameFree } from '@/lib/usernames';
import { username } from '@/lib/validation';

describe('nombres de usuario', () => {
  let db: DB, a: string, b: string;
  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    const mk = async (name: string, u: string) => (await db.insert(schema.users).values({ name, username: u, email: `${u}@x.es`, passwordHash: 'x', isPrivate: false }).returning())[0].id;
    a = await mk('Izan', 'izan'); b = await mk('Izan', 'izan_2');
  });

  it('valida el formato y lo pasa a minúsculas', () => {
    expect(username.parse(' @Izan.HG ')).toBe('izan.hg');
    for (const bad of ['ab', 'con espacio', 'tilde_á', '.punto', 'a'.repeat(21)]) expect(username.safeParse(bad).success, bad).toBe(false);
  });

  it('no se pueden repetir (sin distinguir mayúsculas) ni usar los reservados', async () => {
    expect(await usernameFree(db, 'izan')).toBe(false);
    expect(await usernameFree(db, 'izan', a)).toBe(true); // el tuyo sí
    expect(await usernameFree(db, 'admin')).toBe(false);
    expect(await usernameFree(db, 'nuevo')).toBe(true);
    await expect(updateProfile(db, b, { username: 'izan' })).rejects.toMatchObject({ status: 409 });
    await updateProfile(db, b, { username: 'izan.gym' });
    await expect(db.insert(schema.users).values({ name: 'X', username: 'IZAN.GYM', email: 'x@x.es', passwordHash: 'x' })).rejects.toThrow();
  });

  it('se busca por nombre o por @usuario y se distingue a gente con el mismo nombre', async () => {
    const me = (await db.insert(schema.users).values({ name: 'Yo', username: 'yo_mismo', email: 'yo@x.es', passwordHash: 'x' }).returning())[0].id;
    expect((await searchUsers(db, me, 'izan')).map((r) => r.username).sort()).toEqual(['izan', 'izan.gym']);
    expect((await searchUsers(db, me, '@izan.g')).map((r) => r.username)).toEqual(['izan.gym']);
  });
});
