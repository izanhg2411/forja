import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { Avatar } from '@/components/Avatar';
import { BodyFigure } from '@/components/BodyFigure';
import { CompareBattle, type BattleRow } from '@/components/CompareBattle';
import { getUser } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { loadProfile } from '@/lib/profile';
import { BODY_MUSCLES } from '@/lib/strength';

export const metadata: Metadata = { title: 'Comparar' };

/** Tu cuerpo y el de un amigo, lado a lado, y quién va por delante en cada músculo. */
export default async function ComparePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = (await getUser())!;
  const db = await getDb(), today = todayMadrid();
  const [mine, other] = await Promise.all([loadProfile(db, me, me.id, today), loadProfile(db, me, id, today)]);
  if (!mine?.content || !other?.content || other.isMe) notFound();
  const a = mine.content, b = other.content;
  const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
  const side = (r?: (typeof a.strength.ranks)[number]) => ({ label: r?.rank?.label ?? '—', color: r?.rank?.color ?? 'var(--dim)', level: r?.level ?? null,
    best: r?.best ? `${kg(r.best.weight)} kg × ${r.best.reps}` : null });
  const rows: BattleRow[] = BODY_MUSCLES.flatMap((m) => {
    const x = a.strength.ranks.find((r) => r.muscle === m), y = b.strength.ranks.find((r) => r.muscle === m);
    if (x?.level == null && y?.level == null) return [];
    const lx = x?.level ?? -1, ly = y?.level ?? -1;
    return [{ m, a: side(x), b: side(y), lead: lx === ly ? 0 : lx > ly ? 1 : -1 }];
  });
  const wins = rows.filter((r) => r.lead === 1).length, losses = rows.filter((r) => r.lead === -1).length;
  const col = (p: typeof mine, c: typeof a) => (
    <div className="stack" style={{ alignItems: 'center', gap: '0.3rem', minWidth: 0 }}>
      <Avatar id={p.isMe ? me.id : id} className="avatar-lg" size={76} style={{ borderColor: c.strength.overall?.rank.color ?? 'var(--line)' }} />
      <strong>{p.isMe ? 'Tú' : p.name}</strong>
      {c.strength.overall && <span style={{ color: c.strength.overall.rank.color, fontWeight: 800 }}>{c.strength.overall.rank.label}</span>}
      <BodyFigure body={c.body} ranks={c.strength.ranks} />
    </div>
  );
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 720 }}>
      <Link href={`/u/${id}`} className="dim" style={{ fontSize: '0.9rem' }}>← Perfil de {other.name}</Link>
      <h1>Tú vs {other.name}</h1>
      <p className="card" style={{ fontWeight: 700 }}>Vas por delante en <span style={{ color: 'var(--good)' }}>{wins}</span> músculos y por detrás en <span style={{ color: 'var(--bad)' }}>{losses}</span>.</p>
      <section className="card compare-bodies" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>{col(mine, a)}{col(other, b)}</section>
      <CompareBattle rows={rows} meId={me.id} otherId={id} otherName={other.name} />
    </div>
  );
}
