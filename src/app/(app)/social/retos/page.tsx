import type { Metadata } from 'next';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { exercises, sets, workouts } from '@/db/schema';
import { ChallengeCard } from '@/components/ChallengeCard';
import { NewChallenge } from '@/components/NewChallenge';
import { SocialTabs } from '@/components/SocialTabs';
import { getUser } from '@/lib/auth';
import { listChallenges } from '@/lib/challenges';
import { todayMadrid } from '@/lib/data';
import { followList } from '@/lib/social';

export const metadata: Metadata = { title: 'Retos' };

export default async function ChallengesPage({ searchParams }: { searchParams: Promise<{ con?: string; enviado?: string }> }) {
  const me = (await getUser())!;
  const sp = await searchParams;
  const db = await getDb();
  const [list, following, base] = await Promise.all([
    listChallenges(db, me.id, todayMadrid()),
    me.isDemo ? [] : followList(db, me.id, 'following', me.id),
    db.select({ id: exercises.id, name: exercises.name, muscle: exercises.muscle, equipment: exercises.equipment }).from(exercises).where(isNull(exercises.userId)).orderBy(asc(exercises.muscle), asc(exercises.name)),
  ]);
  const people = following.map((p) => ({ id: p.id, name: p.name }));
  const con = people.find((p) => p.id === sp.con)?.id ?? null;
  // ejercicios que habéis hecho los dos (con peso), para proponerlos primero
  let common: typeof base = [];
  if (con) {
    const rows = await db.select({ id: sets.exerciseId, n: sql<number>`count(distinct ${workouts.userId})::int` }).from(sets).innerJoin(workouts, eq(workouts.id, sets.workoutId))
      .where(and(inArray(workouts.userId, [me.id, con]), sql`${sets.weight} > 0`)).groupBy(sets.exerciseId).having(sql`count(distinct ${workouts.userId}) = 2`);
    const ids = new Set(rows.map((r) => r.id));
    common = base.filter((e) => ids.has(e.id)).slice(0, 8);
  }
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 640 }}>
      <SocialTabs active="retos" />
      <div>
        <h1>Retos</h1>
        <p className="muted" style={{ marginTop: '0.3rem' }}>Reta a un amigo: <b>gana quien más mejore su PR en %</b>, no quien más levante.</p>
      </div>
      {sp.enviado && <p className="card" role="status" style={{ borderColor: 'var(--good)', padding: '0.7rem 1rem' }}>✅ Reto enviado. Empieza cuando lo acepte.</p>}
      {list.length ? list.map((c) => <ChallengeCard key={c.id} c={c} />) : <p className="dim">Aún no tienes retos.</p>}
      {!me.isDemo && (
        <section className="card stack" id="nuevo" style={{ gap: '0.8rem' }}>
          <h2>🏁 Nuevo reto</h2>
          <NewChallenge people={people} exercises={base} common={common} initial={con} />
        </section>
      )}
    </div>
  );
}
