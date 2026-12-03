import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { SocialClient } from '@/components/SocialClient';
import { SocialTabs } from '@/components/SocialTabs';
import { streakMessage } from '@/components/StreakBadge';
import { getUser } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { followCounts, socialOverview } from '@/lib/social';

export const metadata: Metadata = { title: 'Social' };

export default async function SocialPage() {
  const me = (await getUser())!;
  const today = todayMadrid();
  const db = await getDb();
  const [o, counts] = await Promise.all([socialOverview(db, me.id, today), followCounts(db, me.id)]);
  return (
    <div className="stack social-page" style={{ gap: '1.5rem' }}>
      <SocialTabs active="personas" />
      <div className="row between">
        <div>
          <h1>Social</h1>
          <p className="muted" style={{ marginTop: '0.4rem' }}>Sigue a gente para ver sus entrenamientos, su racha y su cuerpo con los rangos.</p>
        </div>
        <Link href="/gym" className="btn btn-sm">🏆 Ranking de tu gym</Link>
        <Link href={`/u/${me.id}`} className="btn btn-sm">Mi perfil · {counts.followers} seguidores</Link>
      </div>
      {me.isDemo
        ? <div className="card"><p className="muted">Las cuentas de demostración no pueden seguir a nadie. Crea una cuenta para hacerlo.</p></div>
        : <SocialClient initial={{ ...o, following: o.following.map((f) => ({ ...f, streakText: streakMessage(f.streak, false, today) })) }} />}
    </div>
  );
}
