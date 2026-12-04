import { getDb } from '@/db';
import { json } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { TAKEN, usernameFree } from '@/lib/usernames';
import { username } from '@/lib/validation';

/** ¿Está libre este nombre de usuario? Para avisar mientras se escribe. */
export async function GET(req: Request) {
  const parsed = username.safeParse(new URL(req.url).searchParams.get('u') ?? '');
  if (!parsed.success) return json({ free: false, error: parsed.error.issues[0].message });
  const me = await getUser().catch(() => null);
  const free = await usernameFree(await getDb(), parsed.data, me?.id);
  return json({ free, username: parsed.data, error: free ? undefined : TAKEN });
}
