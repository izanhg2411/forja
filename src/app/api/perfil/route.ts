import { withUser } from '@/lib/api';
import { updateProfile } from '@/lib/body';
import { profileSchema } from '@/lib/validation';

export const PATCH = withUser(async ({ db, userId, req }) => {
  await updateProfile(db, userId, profileSchema.parse(await req.json()));
});
