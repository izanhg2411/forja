import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { setBlock } from '@/lib/posts';

const uuid = (v: string) => { if (!/^[0-9a-f-]{36}$/i.test(v)) throw new HttpError(400, 'Usuario no válido'); return v; };
export const POST = withUser<{ id: string }>(async ({ db, userId, params }) => setBlock(db, userId, uuid(params.id), true));
export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => setBlock(db, userId, uuid(params.id), false));
