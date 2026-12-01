import { errorResponse, json, sameOrigin } from '@/lib/api';
import { endSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    await endSession();
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
