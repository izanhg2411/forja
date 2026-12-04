import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { RoutinePicker } from '@/components/RoutinePicker';
import { getUser } from '@/lib/auth';
import { getRoutine } from '@/lib/routine';
import { routineCatalog } from '@/lib/routine-catalog';
import { levelFor } from '@/lib/routine-suggest';

export const metadata: Metadata = { title: 'Elegir rutina' };

export default async function ChooseRoutinePage() {
  const me = (await getUser())!;
  const db = await getDb();
  const [cat, level, r] = await Promise.all([routineCatalog(db, me.id), levelFor(db, me.id), getRoutine(db, me.id)]);
  const has = !!r?.days.some((d) => d.items.length);
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 720, width: '100%', marginInline: 'auto' }}>
      <Link href="/rutina" className="dim" style={{ fontSize: '0.9rem' }}>← Mi rutina</Link>
      <h1>{has ? 'Cambiar de rutina' : 'Elige tu rutina'}</h1>
      <p className="muted">Ponte una con un botón. Después la puedes retocar a tu gusto, y tu calendario y tus objetivos de PR se ajustan solos a ella.</p>
      <RoutinePicker library={cat.library} community={cat.community} level={level} hasRoutine={has} />
    </div>
  );
}
