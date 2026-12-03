import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DB } from '@/db';
import * as schema from '@/db/schema';
import { addComment, ageOf, createPost, deleteComment, getPost, listComments, listPosts, ratePost, report, setBest, setBlock, toggleLike } from '@/lib/posts';
import { follow } from '@/lib/social';

let db: DB;
type U = { id: string; isAdmin: boolean; isDemo: boolean; birthDate: string | null };
let ana: U, bea: U, carla: U, admin: U;
const TODAY = '2026-12-03';
const IMG = 'data:image/jpeg;base64,AAAA';

beforeAll(async () => {
  const d = drizzle({ client: new PGlite(), schema });
  await migrate(d, { migrationsFolder: './drizzle' });
  db = d as unknown as DB;
  const mk = async (name: string, isPrivate: boolean, birthDate: string | null, isAdmin = false) => {
    const [u] = await db.insert(schema.users).values({ name, email: `${name}@x.es`, passwordHash: 'x', isPrivate, birthDate, isAdmin }).returning();
    return { id: u.id, isAdmin, isDemo: false, birthDate };
  };
  ana = await mk('Ana', false, '2000-01-01');
  bea = await mk('Bea', true, '2001-05-05');
  carla = await mk('Carla', false, '2012-01-01'); // 14 años
  admin = await mk('Admin', true, null, true);
});

describe('publicaciones', () => {
  it('calcula la edad', () => {
    expect(ageOf('2010-12-04', TODAY)).toBe(15);
    expect(ageOf('2010-12-03', TODAY)).toBe(16);
    expect(ageOf(null, TODAY)).toBeNull();
  });

  it('exige 16 años y algo que publicar', async () => {
    await expect(createPost(db, carla, TODAY, { kind: 'progreso', caption: 'hola', mediaType: null, mediaUrl: null })).rejects.toThrow(/16 años/);
    await expect(createPost(db, admin, TODAY, { kind: 'entreno', caption: 'hola', mediaType: null, mediaUrl: null })).rejects.toThrow(/16 años/);
    await expect(createPost(db, ana, TODAY, { kind: 'entreno', caption: ' ', mediaType: null, mediaUrl: null })).rejects.toThrow(/Añade/);
    await expect(createPost(db, ana, TODAY, { kind: 'puntuame', caption: 'nota?', mediaType: null, mediaUrl: null })).rejects.toThrow(/foto/);
    await expect(createPost(db, ana, TODAY, { kind: 'entreno', caption: 'x', mediaType: 'image', mediaUrl: 'https://malo.com/a.jpg' })).rejects.toThrow(/no válido/);
    await expect(createPost(db, ana, TODAY, { kind: 'tecnica', caption: 'x', mediaType: 'video', mediaUrl: 'https://abc123.public.blob.vercel-storage.com/posts/v.mp4' })).resolves.toBeTruthy();
  });

  it('las cuentas privadas solo las ven sus seguidores; Descubrir solo enseña públicas', async () => {
    const { id } = await createPost(db, bea, TODAY, { kind: 'progreso', caption: 'Ya se me nota la espalda', mediaType: 'image', mediaUrl: IMG });
    await expect(getPost(db, ana, id)).rejects.toThrow(/no la puedes ver/);
    expect((await listPosts(db, ana, { feed: 'descubrir' })).some((p) => p.userId === bea.id)).toBe(false);
    await follow(db, ana.id, bea.id); // solicitud pendiente: aún no
    await expect(getPost(db, ana, id)).rejects.toThrow();
    await db.update(schema.follows).set({ status: 'accepted' });
    expect((await getPost(db, ana, id)).caption).toBe('Ya se me nota la espalda');
    expect((await listPosts(db, ana, { feed: 'siguiendo' })).map((p) => p.userId)).toContain(bea.id);
    expect((await getPost(db, admin, id)).id).toBe(id); // el admin lo ve todo
  });

  it('me gusta, notas del 1 al 10 y mejor corrección', async () => {
    const r = await createPost(db, ana, TODAY, { kind: 'puntuame', caption: '¿Qué nota le dais al pecho?', mediaType: 'image', mediaUrl: IMG });
    expect(await toggleLike(db, bea, r.id)).toBe(true);
    expect(await toggleLike(db, bea, r.id)).toBe(false);
    await expect(ratePost(db, ana, r.id, 10)).rejects.toThrow(/ti/);
    await ratePost(db, bea, r.id, 7);
    await ratePost(db, admin, r.id, 8);
    await ratePost(db, bea, r.id, 9); // cambia su nota
    const p = await getPost(db, ana, r.id);
    expect([p.rating, p.votes]).toEqual([8.5, 2]);

    const c = await createPost(db, ana, TODAY, { kind: 'corrigeme', caption: '¿Bajo bien?', mediaType: 'image', mediaUrl: IMG });
    const c1 = await addComment(db, bea, c.id, 'Baja más la cadera', null);
    await addComment(db, ana, c.id, '¡Gracias!', c1.id);
    await expect(setBest(db, bea.id, c.id, c1.id)).rejects.toThrow(); // solo el autor
    await setBest(db, ana.id, c.id, c1.id);
    expect((await getPost(db, bea, c.id)).bestCommentId).toBe(c1.id);
    await deleteComment(db, ana, c1.id); // el autor de la publicación puede borrar; se van también las respuestas
    expect(await listComments(db, ana.id, c.id)).toEqual([]);
    expect((await getPost(db, ana, c.id)).bestCommentId).toBeNull();
  });

  it('bloquear oculta las publicaciones y deja de seguir; se puede reportar', async () => {
    const { id } = await createPost(db, ana, TODAY, { kind: 'entreno', caption: 'Pierna hecha', mediaType: null, mediaUrl: null });
    await report(db, bea, { postId: id, reason: 'spam' });
    expect((await db.select().from(schema.reports)).length).toBe(1);
    await setBlock(db, ana.id, bea.id, true);
    await expect(getPost(db, bea, id)).rejects.toThrow();
    expect(await db.select().from(schema.follows)).toEqual([]);
    await expect(follow(db, bea.id, ana.id)).rejects.toThrow(/No puedes seguir/);
    await setBlock(db, ana.id, bea.id, false);
    expect((await getPost(db, bea, id)).id).toBe(id);
  });
});
