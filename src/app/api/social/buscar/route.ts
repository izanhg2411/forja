import { withUser } from '@/lib/api';
import { searchUsers } from '@/lib/social';

export const GET = withUser(async ({ db, userId, req }) => {
  const q = new URL(req.url).searchParams.get('q') ?? '';
  return { results: await searchUsers(db, userId, q.slice(0, 40)) };
});
