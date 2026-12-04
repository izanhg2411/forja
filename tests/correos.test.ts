import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { requestReset, resendVerification, resetPassword, sendWelcome, useToken, verifyEmail } from '@/lib/account-mail';
import { outbox } from '@/lib/mail';

const tokenIn = (url: string) => new URL(url).searchParams.get('token')!;

describe('correos de la cuenta', () => {
  let db: DB, ana: string;
  beforeAll(async () => {
    const d = drizzle({ client: new PGlite(), schema });
    await migrate(d, { migrationsFolder: './drizzle' });
    db = d as unknown as DB;
    ana = (await db.insert(schema.users).values({ name: 'Ana López', email: 'ana@x.es', passwordHash: 'viejo' }).returning())[0].id;
  });

  it('bienvenida con enlace que confirma el correo una sola vez', async () => {
    outbox.length = 0;
    await sendWelcome(db, { id: ana, name: 'Ana López', email: 'ana@x.es' });
    expect(outbox[0].to).toBe('ana@x.es');
    expect(outbox[0].title).toContain('Ana');
    const t = tokenIn(outbox[0].button!.url);
    expect(await verifyEmail(db, t)).toBe(true);
    expect(await verifyEmail(db, t)).toBe(false); // ya usado
    const [u] = await db.select().from(schema.users).where(eq(schema.users.id, ana));
    expect(u.emailVerifiedAt).not.toBeNull();
    expect((await resendVerification(db, ana)).already).toBe(true);
  });

  it('recuperar: no dice si el correo existe y el enlace cambia la contraseña y cierra sesiones', async () => {
    outbox.length = 0;
    await requestReset(db, 'nadie@x.es');
    expect(outbox).toHaveLength(0);
    await requestReset(db, 'ANA@x.es');
    expect(outbox).toHaveLength(1);
    await db.insert(schema.sessions).values({ id: 's1', userId: ana, expiresAt: new Date(Date.now() + 86400000) });
    const t = tokenIn(outbox[0].button!.url);
    expect(await useToken(db, t, 'verify')).toBeNull(); // un enlace de contraseña no sirve para confirmar
    await resetPassword(db, t, 'nuevo');
    const [u] = await db.select().from(schema.users).where(eq(schema.users.id, ana));
    expect(u.passwordHash).toBe('nuevo');
    expect(await db.select().from(schema.sessions).where(eq(schema.sessions.userId, ana))).toHaveLength(0);
    await expect(resetPassword(db, t, 'otra')).rejects.toThrow(/caducado/);
  });

  it('un enlace caducado no vale', async () => {
    outbox.length = 0;
    await requestReset(db, 'ana@x.es');
    await db.update(schema.emailTokens).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await useToken(db, tokenIn(outbox[0].button!.url), 'reset')).toBeNull();
  });
});
