import { isNull, eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { exercises } from '@/db/schema';
import { withUser } from '@/lib/api';
import { HttpError, todayMadrid } from '@/lib/data';
import { importRows, parseCsv } from '@/lib/importer';
import { parseNotes, resolveExercises } from '@/lib/notes-import';

const body = z.object({
  csv: z.string().max(3_000_000, 'El archivo es demasiado grande (máximo 3 MB)').optional(),
  notes: z.string().max(1_000_000, 'Demasiado texto (máximo 1 MB): pégalo en varias veces').optional(),
  dryRun: z.boolean(), replace: z.boolean().optional(),
});

/** Revisa (dryRun) o importa un CSV, o el texto pegado de las notas del móvil, en la cuenta de quien lo sube. */
export const POST = withUser(async ({ db, userId, req }) => {
  const { csv, notes, dryRun, replace = false } = body.parse(await req.json());
  if (notes !== undefined) {
    const { rows, unread, days } = parseNotes(notes, todayMadrid());
    if (!rows.length) throw new HttpError(400, 'No hemos encontrado ninguna serie. Revisa que cada día empiece con su fecha y cada ejercicio tenga peso y repeticiones (por ejemplo «Press banca 80x8, 80x8»).');
    const visible = await db.select({ name: exercises.name }).from(exercises).where(or(isNull(exercises.userId), eq(exercises.userId, userId)));
    const matched = resolveExercises(rows, visible.map((e) => e.name));
    const summary = await importRows(db, userId, rows, dryRun, replace);
    return { ...summary, errors: [], errorCount: 0, imported: !dryRun, days, matched: matched.slice(0, 200), unread: unread.slice(0, 30), unreadCount: unread.length };
  }
  if (csv === undefined) throw new HttpError(400, 'Falta el archivo');
  const { rows, errors } = parseCsv(csv);
  if (!rows.length) throw new HttpError(400, errors[0] ?? 'No hay filas que importar');
  // si hay filas con errores, se revisan pero no se importa nada hasta corregirlas
  if (errors.length && !dryRun) throw new HttpError(400, `Corrige primero los errores del archivo (${errors.length})`);
  const summary = await importRows(db, userId, rows, dryRun || errors.length > 0, replace);
  return { ...summary, errors: errors.slice(0, 20), errorCount: errors.length, imported: !dryRun && !errors.length };
});
