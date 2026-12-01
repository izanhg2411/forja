import { withUser } from '@/lib/api';
import { logWeight, weightHistory } from '@/lib/body';
import { weightSchema } from '@/lib/validation';

export const GET = withUser(async ({ db, userId }) => ({ weights: await weightHistory(db, userId) }));

export const POST = withUser(async ({ db, userId, req }) => {
  const { date, weightKg } = weightSchema.parse(await req.json());
  await logWeight(db, userId, date, weightKg);
  return { weights: await weightHistory(db, userId) };
});
