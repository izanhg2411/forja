import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import type { DB } from '@/db';
import { EQUIPMENT, MUSCLES, exercises, sets, workouts } from '@/db/schema';

/**
 * Importación y exportación de entrenamientos en CSV.
 * Columnas (separadas por «;» o «,»; la primera fila es la cabecera):
 *   fecha;entreno;ejercicio;grupo;material;peso_kg;reps;rpe;notas
 * - Una fila por serie. Un entrenamiento sin detalle: una fila con «ejercicio» vacío.
 * - fecha: AAAA-MM-DD o DD/MM/AAAA. peso_kg admite coma decimal.
 * - Si el ejercicio no existe, se crea como ejercicio propio con su grupo y material.
 * - Las notas de todas las filas de un entrenamiento se juntan en sus notas.
 */
export const CSV_HEADER = ['fecha', 'entreno', 'ejercicio', 'grupo', 'material', 'peso_kg', 'reps', 'rpe', 'notas'];
export const MAX_ROWS = 20_000;

export type ImportRow = { line: number; date: string; title: string; exercise: string; muscle: string; equipment: string; weight: number | null; reps: number | null; rpe: number | null; notes: string };

/** Separa una línea CSV respetando comillas («"a;b"» es un solo campo). */
function splitLine(line: string, sep: string) {
  const out: string[] = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

function parseDate(v: string) {
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let y: number, mo: number, d: number;
  if (m) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else return null;
  const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dt = new Date(iso + 'T12:00:00Z');
  return dt.getUTCMonth() + 1 === mo && dt.getUTCDate() === d && y >= 2000 && y <= 2100 ? iso : null;
}

const num = (v: string) => (v === '' ? null : Number(v.replace(',', '.')));

export function parseCsv(text: string): { rows: ImportRow[]; errors: string[] } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  const first = lines.findIndex((l) => l.trim());
  if (first < 0) return { rows: [], errors: ['El archivo está vacío'] };
  const sep = (lines[first].match(/;/g)?.length ?? 0) >= (lines[first].match(/,/g)?.length ?? 0) ? ';' : ',';
  const head = splitLine(lines[first], sep).map((h) => h.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim());
  const col = (name: string) => head.indexOf(name);
  for (const req of ['fecha', 'ejercicio', 'peso_kg', 'reps']) {
    if (col(req) < 0) return { rows: [], errors: [`Falta la columna «${req}» en la cabecera`] };
  }
  const rows: ImportRow[] = [], errors: string[] = [];
  for (let i = first + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    if (rows.length >= MAX_ROWS) { errors.push(`Como máximo ${MAX_ROWS} filas por importación`); break; }
    const f = splitLine(lines[i], sep);
    const get = (n: string) => (col(n) >= 0 ? f[col(n)] ?? '' : '');
    const line = i + 1;
    const date = parseDate(get('fecha'));
    if (!date) { errors.push(`Línea ${line}: fecha no válida («${get('fecha')}»)`); continue; }
    const exercise = get('ejercicio').slice(0, 60);
    const weight = num(get('peso_kg')), reps = num(get('reps')), rpe = num(get('rpe'));
    if (exercise) {
      if (weight == null || !Number.isFinite(weight) || weight < 0 || weight > 1000) { errors.push(`Línea ${line}: peso no válido`); continue; }
      if (reps == null || !Number.isInteger(reps) || reps < 1 || reps > 500) { errors.push(`Línea ${line}: repeticiones no válidas`); continue; }
      if (rpe != null && (!Number.isFinite(rpe) || rpe < 1 || rpe > 10)) { errors.push(`Línea ${line}: RPE no válido`); continue; }
    }
    rows.push({
      line, date, title: get('entreno').slice(0, 80), exercise, muscle: get('grupo'), equipment: get('material'),
      weight: exercise ? weight : null, reps: exercise ? reps : null, rpe: exercise ? rpe : null, notes: get('notas').slice(0, 500),
    });
  }
  return { rows, errors };
}

/**
 * Importa (o solo revisa, con dryRun) las filas en la cuenta del usuario.
 * Con `replace`, primero borra los entrenos que ya hubiera en las fechas del archivo (para corregir una importación).
 */
export async function importRows(db: DB, userId: string, rows: ImportRow[], dryRun: boolean, replace = false) {
  // entrenamientos: mismas fecha y nombre, en el orden del archivo
  const groups = new Map<string, { date: string; title: string; notes: string[]; rows: ImportRow[] }>();
  for (const r of rows) {
    const key = `${r.date}|${r.title}`;
    const g = groups.get(key) ?? { date: r.date, title: r.title, notes: [], rows: [] };
    if (r.notes && !g.notes.includes(r.notes)) g.notes.push(r.notes);
    if (r.exercise) g.rows.push(r);
    groups.set(key, g);
  }

  // los que ya existen (misma fecha y nombre) no se vuelven a importar
  const dates = [...new Set([...groups.values()].map((g) => g.date))];
  const existing = dates.length
    ? await db.select({ date: workouts.date, title: workouts.title }).from(workouts).where(and(eq(workouts.userId, userId), inArray(workouts.date, dates)))
    : [];
  const exists = new Set(existing.map((w) => `${w.date}|${w.title}`));
  const toImport = [...groups.entries()].filter(([k]) => replace || !exists.has(k)).map(([, g]) => g);

  // ejercicios: por nombre (sin distinguir mayúsculas) entre el catálogo y los propios
  const visible = await db.select({ id: exercises.id, name: exercises.name }).from(exercises)
    .where(or(isNull(exercises.userId), eq(exercises.userId, userId)));
  const byName = new Map(visible.map((e) => [e.name.toLowerCase(), e.id]));
  const newExercises = new Map<string, { name: string; muscle: string; equipment: string }>();
  for (const g of toImport) for (const r of g.rows) {
    const k = r.exercise.toLowerCase();
    if (!byName.has(k) && !newExercises.has(k)) {
      newExercises.set(k, {
        name: r.exercise,
        muscle: (MUSCLES as readonly string[]).includes(r.muscle) ? r.muscle : 'Cuerpo completo',
        equipment: (EQUIPMENT as readonly string[]).includes(r.equipment) ? r.equipment : 'Otro',
      });
    }
  }

  const summary = {
    workouts: toImport.length,
    withSets: toImport.filter((g) => g.rows.length).length,
    sets: toImport.reduce((n, g) => n + g.rows.length, 0),
    skipped: groups.size - toImport.length,
    replaced: replace ? existing.length : 0,
    newExercises: [...newExercises.values()].map((e) => e.name),
    from: toImport.map((g) => g.date).sort()[0] ?? null,
    to: toImport.map((g) => g.date).sort().at(-1) ?? null,
  };
  if (dryRun || !toImport.length) return summary;

  await db.transaction(async (tx) => {
    if (replace && dates.length) await tx.delete(workouts).where(and(eq(workouts.userId, userId), inArray(workouts.date, dates)));
    if (newExercises.size) {
      const created = await tx.insert(exercises).values([...newExercises.values()].map((e) => ({ ...e, userId }))).returning({ id: exercises.id, name: exercises.name });
      for (const c of created) byName.set(c.name.toLowerCase(), c.id);
    }
    for (const g of toImport) {
      const base = new Date(g.date + 'T12:00:00Z').getTime();
      const [w] = await tx.insert(workouts).values({
        userId, date: g.date, title: g.title, notes: g.notes.join(' | ').slice(0, 1000), createdAt: new Date(base),
      }).returning({ id: workouts.id });
      if (g.rows.length) {
        // la hora de cada serie mantiene el orden, pero sin inventar descansos (1 s entre series)
        await tx.insert(sets).values(g.rows.map((r, i) => ({
          workoutId: w.id, exerciseId: byName.get(r.exercise.toLowerCase())!, weight: r.weight!, reps: r.reps!, rpe: r.rpe, createdAt: new Date(base + i * 1000),
        })));
      }
    }
  });
  return summary;
}

const q = (v: string | number | null | undefined) => {
  const s = v == null ? '' : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Todos los entrenamientos del usuario en el mismo formato que la importación. */
export async function exportCsv(db: DB, userId: string) {
  const ws = await db.select().from(workouts).where(eq(workouts.userId, userId)).orderBy(workouts.date, workouts.id);
  const rows = ws.length ? await db.select({
    workoutId: sets.workoutId, weight: sets.weight, reps: sets.reps, rpe: sets.rpe,
    name: exercises.name, muscle: exercises.muscle, equipment: exercises.equipment,
  }).from(sets).innerJoin(exercises, eq(exercises.id, sets.exerciseId)).where(inArray(sets.workoutId, ws.map((w) => w.id))).orderBy(sets.workoutId, sets.id) : [];
  const out = [CSV_HEADER.join(';')];
  const kg = (n: number) => String(n).replace('.', ',');
  for (const w of ws) {
    const mine = rows.filter((r) => r.workoutId === w.id);
    if (!mine.length) out.push([w.date, w.title, '', '', '', '', '', '', w.notes].map(q).join(';'));
    mine.forEach((r, i) => out.push([w.date, w.title, r.name, r.muscle, r.equipment, kg(r.weight), r.reps, r.rpe == null ? '' : kg(r.rpe), i === 0 ? w.notes : ''].map(q).join(';')));
  }
  return '﻿' + out.join('\r\n') + '\r\n'; // BOM: Excel abre bien las tildes
}

