import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getDb } from '@/db';
import { getUser } from './auth';
import { HttpError } from './data';
import { firstError } from './validation';

/** Envuelve un manejador de la API: comprueba la sesión y convierte errores en JSON. */
export function withUser<C>(handler: (ctx: { db: Awaited<ReturnType<typeof getDb>>; userId: string; req: Request; params: C }) => Promise<unknown>) {
  return async (req: Request, context: { params: Promise<C> }) => {
    try {
      // las peticiones que cambian datos tienen que venir de esta misma web
      if (req.method !== 'GET' && !sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
      const user = await getUser();
      if (!user) return json({ error: 'Inicia sesión para continuar' }, 401);
      const db = await getDb();
      const data = await handler({ db, userId: user.id, req, params: await context.params });
      return data instanceof Response ? data : json(data ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return json({ error: e.message }, e.status);
  if (e instanceof ZodError) return json({ error: firstError(e) }, 400);
  if (e instanceof SyntaxError) return json({ error: 'JSON no válido' }, 400);
  console.error(e);
  return json({ error: 'Algo ha fallado. Inténtalo de nuevo.' }, 500);
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return true; // peticiones sin Origin (mismo sitio en navegadores antiguos, tests)
  return origin === new URL(req.url).origin || origin === `${req.headers.get('x-forwarded-proto') ?? 'http'}://${req.headers.get('host')}`;
}

export function idParam(v: string) {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, 'Identificador no válido');
  return n;
}
