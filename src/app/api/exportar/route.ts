import { withUser } from '@/lib/api';
import { exportCsv } from '@/lib/importer';
import { todayMadrid } from '@/lib/data';

/** Descarga de todos tus entrenamientos en CSV (el mismo formato que la importación). */
export const GET = withUser(async ({ db, userId }) =>
  new Response(await exportCsv(db, userId), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="ironrivals-entrenamientos-${todayMadrid()}.csv"`,
      'cache-control': 'no-store',
    },
  }));
