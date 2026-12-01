import 'server-only';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';
import { seedBaseExercises } from './seed-base';

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

const g = globalThis as unknown as { __forjaDb?: Promise<DB> };

async function create(): Promise<DB> {
  // la integración de Neon en Vercel crea DATABASE_URL (y también POSTGRES_URL)
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url && process.env.VERCEL) throw new Error('Falta DATABASE_URL: conecta una base de datos de Neon al proyecto en Vercel.');
  if (url) {
    // Producción: PostgreSQL en Neon (las migraciones se aplican en el despliegue)
    const { Pool } = await import('@neondatabase/serverless');
    const { drizzle } = await import('drizzle-orm/neon-serverless');
    return drizzle({ client: new Pool({ connectionString: url }), schema }) as unknown as DB;
  }
  // Local y pruebas: PostgreSQL embebido (PGlite), con migraciones al arrancar
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const client = new PGlite(process.env.PGLITE_DIR || './.pglite');
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: './drizzle' });
  await seedBaseExercises(db as unknown as DB);
  const { setupOwner } = await import('@/lib/owner');
  await setupOwner(db as unknown as DB);
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  if (!g.__forjaDb) g.__forjaDb = create();
  return g.__forjaDb;
}
