import { idParam, withUser } from '@/lib/api';
import { toggleLike } from '@/lib/posts';
import { viewerOf } from '@/lib/viewer';

export const POST = withUser<{ id: string }>(async ({ db, userId, params }) => ({ liked: await toggleLike(db, await viewerOf(db, userId), idParam(params.id)) }));
