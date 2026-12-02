import { createHash } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { getUser } from '@/lib/auth';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Foto de perfil de un usuario; si no tiene, un círculo con su inicial (SVG). Solo con sesión iniciada. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getUser()) || !/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const [u] = await (await getDb()).select({ name: users.name, avatar: users.avatar }).from(users).where(eq(users.id, id)).limit(1);
  if (!u) return new Response(null, { status: 404 });
  // el móvil la guarda, pero pregunta cada vez si ha cambiado: al cambiar la foto se ve al momento
  const etag = `"${createHash('sha1').update(u.avatar ?? u.name).digest('base64url').slice(0, 16)}"`;
  const headers = { 'cache-control': 'private, no-cache', etag };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
  const m = u.avatar?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (m) return new Response(Buffer.from(m[2], 'base64'), { headers: { ...headers, 'content-type': m[1] } });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#3a2414"/><text x="32" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-size="28" font-weight="800" fill="#ff8a3d">${esc(u.name.trim().charAt(0).toUpperCase() || '?')}</text></svg>`;
  return new Response(svg, { headers: { ...headers, 'content-type': 'image/svg+xml' } });
}
