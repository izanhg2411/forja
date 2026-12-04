import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { ProfileForm } from '@/components/ProfileForm';
import { gymNames } from '@/lib/gym';
import { WeightLog } from '@/components/WeightLog';
import { getUser } from '@/lib/auth';
import { weightHistory } from '@/lib/body';
import { todayMadrid } from '@/lib/data';
import { publicProfile } from '@/lib/social';

export const metadata: Metadata = { title: 'Editar perfil' };

export default async function EditProfile() {
  const me = (await getUser())!;
  const db = await getDb();
  const [p, weights, gyms] = await Promise.all([publicProfile(db, me.id), weightHistory(db, me.id), gymNames(db)]);
  return (
    <div className="stack" style={{ gap: '1.3rem', maxWidth: 680, width: '100%', marginInline: 'auto' }}>
      <Link href={`/u/${me.id}`} className="dim" style={{ fontSize: '0.9rem' }}>← Mi perfil</Link>
      <h1>Editar perfil</h1>
      <ProfileForm mode="editar" initial={{
        name: p!.name, username: p!.username, gender: p!.gender, birthDate: p!.birthDate, heightCm: p!.heightCm, weightKg: weights.at(-1)?.weightKg ?? null,
        isPrivate: p!.isPrivate, showBodyStats: p!.showBodyStats, gym: p!.gym, avatar: p!.avatar, instagram: p!.instagram, tiktok: p!.tiktok,
      }} gyms={gyms} />
      <WeightLog initial={weights} today={todayMadrid()} />
      <p><Link href="/cuenta">Cuenta, importar o exportar datos y borrar cuenta →</Link></p>
    </div>
  );
}
