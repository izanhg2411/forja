import { z } from 'zod';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { getUser, impersonate } from '@/lib/auth';

const NEXT = ['/entrenar', '/rutina', '/historial', '/perfil/editar', '/cuenta'] as const;
const body = z.object({ next: z.enum(NEXT).optional() });

/** Solo admin: entrar en la cuenta de un usuario para ayudarle o corregir algo. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const me = await getUser();
    if (!me?.isAdmin || me.impersonator) return json({ error: 'No encontrado' }, 404);
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id) || id === me.id) return json({ error: 'Usuario no válido' }, 400);
    const { next } = body.parse(await req.json().catch(() => ({})));
    try { await impersonate(me, id); } catch (e) { return json({ error: (e as Error).message }, 400); }
    return json({ ok: true, next: next ?? '/entrenar' });
  } catch (e) {
    return errorResponse(e);
  }
}
