import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { PeopleList } from '@/components/PeopleList';
import { getUser } from '@/lib/auth';
import { canView, followList, publicProfile } from '@/lib/social';

export const metadata: Metadata = { title: 'Seguidores' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = (await getUser())!;
  const db = await getDb();
  const owner = await publicProfile(db, id);
  if (!owner || !(await canView(db, me, owner))) notFound();
  const people = await followList(db, id, 'followers', me.id);
  return (
    <div className="stack" style={{ gap: '1.2rem' }}>
      <Link href={`/u/${id}`} className="dim" style={{ fontSize: '0.9rem' }}>← {owner.name}</Link>
      <h1>Seguidores <span className="dim num" style={{ fontSize: '1.2rem' }}>{people.length}</span></h1>
      <PeopleList people={people.map((p) => (p.id === me.id ? { ...p, name: `${p.name} (tú)`, state: 'none' as const } : p))} empty="Todavía no le sigue nadie." />
    </div>
  );
}
