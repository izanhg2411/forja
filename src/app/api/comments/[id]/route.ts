import { idParam, withUser } from '@/lib/api';
import { deleteComment } from '@/lib/posts';
import { viewerOf } from '@/lib/viewer';

export const DELETE = withUser<{ id: string }>(async ({ db, userId, params }) => deleteComment(db, await viewerOf(db, userId), idParam(params.id)));
