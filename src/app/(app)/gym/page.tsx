import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { getUser } from '@/lib/auth';
import { gymRanking } from '@/lib/gym';
import { BODY_MUSCLES } from '@/lib/strength';

export const metadata: Metadata = { title: 'Ranking de tu gym' };

export default async function GymPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = (await getUser())!;
  const { m } = await searchParams;
  const muscle = BODY_MUSCLES.find((x) => x === m) ?? null;
  const { gym, members } = await gymRanking(await getDb(), me.id);

  if (!gym) return (
    <div className="stack" style={{ maxWidth: 680 }}>
      <h1>Ranking de tu gym</h1>
      <p className="card">Compite con la gente de tu gimnasio. Escribe tu gimnasio en <Link href="/perfil/editar">Editar perfil</Link> y aparecerás aquí con los demás.</p>
    </div>
  );

  const list = muscle
    ? members.map((u) => ({ ...u, r: u.ranks.find((x) => x.muscle === muscle) ?? null }))
        .sort((a, b) => (b.r?.level ?? -1) - (a.r?.level ?? -1))
        .map((u) => ({ ...u, label: u.r?.rank?.label ?? '—', color: u.r?.rank?.color ?? 'var(--dim)' }))
    : members.map((u) => ({ ...u, label: u.overall?.rank.label ?? '—', color: u.overall?.rank.color ?? 'var(--dim)' }));

  return (
    <div className="stack" style={{ maxWidth: 680, gap: '1rem' }}>
      <p className="eyebrow">Ranking de tu gym</p>
      <h1>{gym}</h1>
      <nav className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }} aria-label="Músculo">
        <Link href="/gym" className="btn btn-sm" aria-current={!muscle ? 'page' : undefined}>Global</Link>
        {BODY_MUSCLES.map((x) => <Link key={x} href={`/gym?m=${encodeURIComponent(x)}`} className="btn btn-sm" aria-current={muscle === x ? 'page' : undefined}>{x}</Link>)}
      </nav>
      <ol className="card stack gym-ranking" style={{ listStyle: 'none', padding: '0.6rem 1rem', margin: 0 }}>
        {list.map((u, i) => (
          <li key={u.id} className="row" style={{ justifyContent: 'space-between', padding: '0.45rem 0', borderBottom: '1px solid var(--line)', fontWeight: u.me ? 800 : 500 }}>
            <span><span className="num dim" style={{ display: 'inline-block', width: '2rem' }}>{i + 1}</span>
              <Link href={`/u/${u.id}`}>{u.name}</Link>{u.me && ' (tú)'}</span>
            <span style={{ color: u.color, fontWeight: 800 }}>{u.label}</span>
          </li>
        ))}
      </ol>
      <p className="dim" style={{ fontSize: '0.85rem' }}>Salen las cuentas públicas de este gimnasio y las privadas que sigues. Para salir del ranking, deja vacío tu gimnasio en <Link href="/perfil/editar">Editar perfil</Link>.</p>
    </div>
  );
}
