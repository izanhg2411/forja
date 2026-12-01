import { errorResponse, json, sameOrigin } from '@/lib/api';
import { getUser, stopImpersonating } from '@/lib/auth';

/** Salir de la cuenta del usuario y volver a la del admin. */
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const me = await getUser();
    if (!me?.impersonator) return json({ error: 'No estás dentro de otra cuenta' }, 400);
    const userId = await stopImpersonating(me);
    return json({ ok: true, next: `/admin/usuarios/${userId}` });
  } catch (e) {
    return errorResponse(e);
  }
}
