import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { PostComposer } from '@/components/PostComposer';
import { getUser } from '@/lib/auth';
import { listExercises, todayMadrid } from '@/lib/data';
import { ageOf, MIN_AGE } from '@/lib/posts';

export const metadata: Metadata = { title: 'Nueva publicación' };

export default async function PublishPage() {
  const me = (await getUser())!;
  const db = await getDb();
  const [u] = await db.select({ birthDate: users.birthDate }).from(users).where(eq(users.id, me.id)).limit(1);
  const age = ageOf(u?.birthDate ?? null, todayMadrid());
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 640 }}>
      <Link href="/social/feed" className="dim" style={{ fontSize: '0.9rem' }}>← Publicaciones</Link>
      <h1>Nueva publicación</h1>
      {me.isDemo ? <p className="card">Las cuentas de demostración no pueden publicar. Crea una cuenta para hacerlo.</p>
        : age != null && age < MIN_AGE ? <p className="card">Para publicar tienes que tener {MIN_AGE} años o más.</p>
          : <PostComposer userId={me.id} blob={!!process.env.BLOB_READ_WRITE_TOKEN} askAge={age == null}
              exercises={(await listExercises(db, me.id)).map((x) => ({ id: x.id, name: x.name }))} />}
    </div>
  );
}
