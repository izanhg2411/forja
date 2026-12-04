import { after } from 'next/server';
import { idParam, withUser } from '@/lib/api';
import { addSet, todayMadrid } from '@/lib/data';
import { leagueOvertakes } from '@/lib/notices';
import { setCreateSchema } from '@/lib/validation';

export const POST = withUser<{ id: string }>(async ({ db, userId, req, params }) => {
  const input = setCreateSchema.parse(await req.json());
  const set = await addSet(db, userId, idParam(params.id), input);
  // si con esta serie adelantas a alguien en la liga, se le avisa (después de responder, sin hacerte esperar)
  after(() => leagueOvertakes(db, userId, set.id, todayMadrid()).catch((e) => console.error('liga', e)));
  return { set };
});
