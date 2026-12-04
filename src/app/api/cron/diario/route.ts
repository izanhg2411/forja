import { getDb } from '@/db';
import { errorResponse, json } from '@/lib/api';
import { todayMadrid } from '@/lib/data';
import { dailyNotices } from '@/lib/notices';

export const maxDuration = 60;

/**
 * Lo lanza el cron de Vercel una vez al día (vercel.json): resultados de la liga, retos terminados
 * y recordatorio de pesarse. Cada aviso se marca como enviado, así que llamarlo dos veces no repite nada.
 * Si existe CRON_SECRET en Vercel, solo acepta las llamadas que lo traen (Vercel lo añade solo).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return json({ error: 'No autorizado' }, 401);
  try {
    return json(await dailyNotices(await getDb(), todayMadrid()));
  } catch (e) {
    return errorResponse(e);
  }
}
