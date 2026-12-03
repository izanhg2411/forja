import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { POST_KINDS, type PostKind } from '@/db/schema';
import { PostCard } from '@/components/PostCard';
import { KINDS } from '@/lib/post-kinds';
import { SocialTabs } from '@/components/SocialTabs';
import { getUser } from '@/lib/auth';
import { listPosts } from '@/lib/posts';

export const metadata: Metadata = { title: 'Publicaciones' };

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ f?: string; tipo?: string; antes?: string }> }) {
  const me = (await getUser())!;
  const sp = await searchParams;
  const feed = sp.f === 'descubrir' ? 'descubrir' : 'siguiendo';
  const kind = POST_KINDS.find((k) => k === sp.tipo) ?? null;
  const before = Number(sp.antes) > 0 ? Number(sp.antes) : null;
  const items = await listPosts(await getDb(), me, { feed, kind, before, limit: 20 });
  const url = (o: { f?: string; tipo?: PostKind | null; antes?: number }) => {
    const q = new URLSearchParams();
    if ((o.f ?? feed) === 'descubrir') q.set('f', 'descubrir');
    const t = o.tipo === undefined ? kind : o.tipo; if (t) q.set('tipo', t);
    if (o.antes) q.set('antes', String(o.antes));
    return `/social/feed${q.size ? `?${q}` : ''}`;
  };
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 640 }}>
      <SocialTabs active="feed" />
      <div className="row between">
        <h1>Publicaciones</h1>
        {!me.isDemo && <Link href="/social/publicar" className="btn btn-primary btn-sm">＋ Publicar</Link>}
      </div>
      <nav className="row" style={{ gap: '0.4rem' }} aria-label="Feed">
        <Link href={url({ f: 'siguiendo', antes: undefined })} className="btn btn-sm" aria-current={feed === 'siguiendo' ? 'page' : undefined}>Siguiendo</Link>
        <Link href={url({ f: 'descubrir', antes: undefined })} className="btn btn-sm" aria-current={feed === 'descubrir' ? 'page' : undefined}>Descubrir</Link>
      </nav>
      <nav className="row chips-scroll" style={{ gap: '0.4rem' }} aria-label="Tipo">
        <Link href={url({ tipo: null })} className="btn btn-sm" aria-current={!kind ? 'page' : undefined}>Todo</Link>
        {POST_KINDS.map((k) => <Link key={k} href={url({ tipo: k })} className="btn btn-sm" aria-current={kind === k ? 'page' : undefined}>{KINDS[k].emoji} {KINDS[k].label}</Link>)}
      </nav>
      {items.length === 0 && (
        <p className="card dim">{feed === 'siguiendo'
          ? <>Aquí salen tus publicaciones y las de la gente que sigues. Mira en <Link href={url({ f: 'descubrir' })}>Descubrir</Link> o sigue a gente desde <Link href="/social">Personas</Link>.</>
          : 'Aún no hay publicaciones de cuentas públicas. ¡Sé el primero en publicar!'}</p>
      )}
      {items.map((p) => <PostCard key={p.id} post={p} meId={me.id} isAdmin={me.isAdmin} />)}
      {items.length === 20 && <Link href={url({ antes: items[items.length - 1].id })} className="btn" style={{ justifySelf: 'center' }}>Ver más</Link>}
    </div>
  );
}
