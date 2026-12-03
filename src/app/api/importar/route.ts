import { z } from 'zod';
import { withUser } from '@/lib/api';
import { HttpError } from '@/lib/data';
import { importRows, parseCsv } from '@/lib/importer';

const body = z.object({ csv: z.string().max(3_000_000, 'El archivo es demasiado grande (máximo 3 MB)'), dryRun: z.boolean(), replace: z.boolean().optional() });

/** Revisa (dryRun) o importa un CSV de entrenamientos en la cuenta de quien lo sube. */
export const POST = withUser(async ({ db, userId, req }) => {
  const { csv, dryRun, replace = false } = body.parse(await req.json());
  const { rows, errors } = parseCsv(csv);
  if (!rows.length) throw new HttpError(400, errors[0] ?? 'No hay filas que importar');
  // si hay filas con errores, se revisan pero no se importa nada hasta corregirlas
  if (errors.length && !dryRun) throw new HttpError(400, `Corrige primero los errores del archivo (${errors.length})`);
  const summary = await importRows(db, userId, rows, dryRun || errors.length > 0, replace);
  return { ...summary, errors: errors.slice(0, 20), errorCount: errors.length, imported: !dryRun && !errors.length };
});
