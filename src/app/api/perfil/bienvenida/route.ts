import { withUser } from '@/lib/api';
import { logWeight, updateProfile } from '@/lib/body';
import { todayMadrid } from '@/lib/data';
import { onboardingSchema } from '@/lib/validation';

/** Registro inicial: género, fecha de nacimiento, altura, peso y privacidad. */
export const POST = withUser(async ({ db, userId, req }) => {
  const { weightKg, ...profile } = onboardingSchema.parse(await req.json());
  await updateProfile(db, userId, profile, { onboard: true });
  await logWeight(db, userId, todayMadrid(), weightKg);
});
