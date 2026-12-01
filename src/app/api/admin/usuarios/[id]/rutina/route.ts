import { getDb } from '@/db';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { copyRoutineTo } from '@/lib/routine';

/** Solo admin: pone su propia rutina a otro usuario. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const user = await getUser();
    if (!user?.isAdmin) return json({ error: 'No encontrado' }, 404);
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Usuario no válido' }, 400);
    if (id === user.id) return json({ error: 'Esa ya es tu rutina' }, 400);
    return json(await copyRoutineTo(await getDb(), user.id, id));
  } catch (e) {
    return errorResponse(e);
  }
}
