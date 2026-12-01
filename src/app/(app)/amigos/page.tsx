import type { Metadata } from 'next';
import { getDb } from '@/db';
import { FriendsClient } from '@/components/FriendsClient';
import { getUser } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { friendsOverview } from '@/lib/social';
import { streakMessage } from '@/components/StreakBadge';

export const metadata: Metadata = { title: 'Amigos' };

export default async function FriendsPage() {
  const user = (await getUser())!;
  const today = todayMadrid();
  const o = await friendsOverview(await getDb(), user.id, today);
  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div>
        <h1>Amigos</h1>
        <p className="muted" style={{ marginTop: '0.4rem' }}>Busca a gente por su nombre. Tus amigos ven tus entrenamientos, tu racha y si estás conectado, y tú los suyos.</p>
      </div>
      {user.isDemo
        ? <div className="card"><p className="muted">Las cuentas de demostración no pueden añadir amigos. Crea una cuenta para hacerlo.</p></div>
        : <FriendsClient initial={{
            friends: o.friends.map((f) => ({ ...f, streakText: streakMessage(f.streak, false, today) })),
            received: o.received, sent: o.sent,
          }} />}
    </div>
  );
}
