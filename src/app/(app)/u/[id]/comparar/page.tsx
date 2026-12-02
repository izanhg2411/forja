import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { BodyFigure } from '@/components/BodyFigure';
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
  let wins = 0, losses = 0;
  const rows = BODY_MUSCLES.map((m) => {
    const x = a.strength.ranks.find((r) => r.muscle === m), y = b.strength.ranks.find((r) => r.muscle === m);
    const lx = x?.level ?? -1, ly = y?.level ?? -1;
    if (lx > ly) wins++; else if (ly > lx) losses++;
    return { m, x, y, lead: lx === ly ? 0 : lx > ly ? 1 : -1 };
  });
  const col = (p: typeof mine, c: typeof a) => (
    <div className="stack" style={{ alignItems: 'center', gap: '0.3rem', minWidth: 0 }}>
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
      <section className="card stack" style={{ gap: 0 }}>
        {rows.map(({ m, x, y, lead }) => (
          <div key={m} className="compare-row" style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.5rem', padding: '0.45rem 0', borderBottom: '1px solid var(--line)', alignItems: 'center' }}>
            <span style={{ color: x?.rank?.color ?? 'var(--dim)', fontWeight: lead === 1 ? 800 : 500 }}>{lead === 1 && '▲ '}{x?.rank?.label ?? '—'}</span>
            <span className="dim" style={{ fontSize: '0.85rem', textAlign: 'center' }}>{m}</span>
            <span style={{ color: y?.rank?.color ?? 'var(--dim)', fontWeight: lead === -1 ? 800 : 500, textAlign: 'right' }}>{y?.rank?.label ?? '—'}{lead === -1 && ' ▲'}</span>
          </div>
        ))}
      </section>
    </div>
  );
}
