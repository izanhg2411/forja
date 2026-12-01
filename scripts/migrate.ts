// Aplica las migraciones y los ejercicios base en la base de datos de producción (Neon).
import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import * as schema from '../src/db/schema';
import { seedBaseExercises } from '../src/db/seed-base';
import { applyOwnerFixes, setupOwner } from '../src/lib/owner';
import type { DB } from '../src/db/index';

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) { console.log('Sin DATABASE_URL: se omite la migración (en local se usa PGlite).'); return; }
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema });
  await migrate(db, { migrationsFolder: './drizzle' });
  await seedBaseExercises(db as unknown as DB);
  console.log('Dueño:', await setupOwner(db as unknown as DB));
  console.log('Arreglos:', await applyOwnerFixes(db as unknown as DB));
  await pool.end();
  console.log('Migraciones aplicadas.');
}
main().catch((e) => { console.error(e); process.exit(1); });
