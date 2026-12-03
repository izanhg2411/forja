import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { deleteUserMedia } from '@/lib/media';

const body = z.object({ confirm: z.string() });

/** Solo admin: borrar la cuenta de un usuario con todos sus datos. Hay que escribir su nombre para confirmar. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const me = await getUser();
    if (!me?.isAdmin || me.impersonator) return json({ error: 'No encontrado' }, 404);
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Usuario no válido' }, 400);
    if (id === me.id) return json({ error: 'Tu propia cuenta se borra desde Mi cuenta' }, 400);
    const db = await getDb();
    const [t] = await db.select({ name: users.name, isAdmin: users.isAdmin }).from(users).where(eq(users.id, id)).limit(1);
    if (!t) return json({ error: 'Ese usuario no existe' }, 404);
    if (t.isAdmin) return json({ error: 'No se puede borrar a otro admin' }, 400);
    const { confirm } = body.parse(await req.json());
    if (confirm.trim() !== t.name) return json({ error: `Escribe «${t.name}» exactamente para confirmar` }, 400);
    await deleteUserMedia(db, id);
    await db.delete(users).where(eq(users.id, id)); // en cascada: entrenamientos, rutina, seguidores, sesiones…
    console.log(`[admin] ${me.id} borra la cuenta ${id}`);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
