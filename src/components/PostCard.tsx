'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar } from './Avatar';
import { KINDS } from '@/lib/post-kinds';

export type PostData = {
  id: number; userId: string; name: string; kind: 'entreno' | 'progreso' | 'puntuame' | 'tecnica' | 'corrigeme'; caption: string;
  mediaType: 'image' | 'video' | null; mediaUrl: string | null; exercise: string | null; bestCommentId: number | null; createdAt: string;
  likes: number; liked: boolean; comments: number; rating: number | null; votes: number; myScore: number | null;
};

export { KINDS };

export async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Algo ha fallado');
  return data;
}

/** «ahora», «hace 5 min», «hace 3 h», «hace 2 d», o la fecha. */
export function ago(iso: string, now = Date.now()) {
  const min = Math.floor((now - Date.parse(iso)) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.floor(min / 60)} h`;
  if (min < 7 * 1440) return `hace ${Math.floor(min / 1440)} d`;
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function PostCard({ post, meId, isAdmin, detail = false }: { post: PostData; meId: string; isAdmin: boolean; detail?: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(post);
  const [menu, setMenu] = useState(false), [msg, setMsg] = useState('');
  const mine = p.userId === meId;
  const k = KINDS[p.kind];

  async function like() {
    setP((x) => ({ ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) }));
    try { await api(`/api/posts/${p.id}/like`, 'POST'); } catch (e) { setMsg((e as Error).message); setP(post); }
  }
  async function rate(score: number) {
    try {
      await api(`/api/posts/${p.id}/rate`, 'POST', { score });
      const votes = p.votes + (p.myScore == null ? 1 : 0);
      const sum = (p.rating ?? 0) * p.votes - (p.myScore ?? 0) + score;
      setP({ ...p, myScore: score, votes, rating: Math.round((sum / votes) * 10) / 10 });
    } catch (e) { setMsg((e as Error).message); }
  }
  async function remove() {
    if (!confirm('¿Borrar esta publicación? No se puede deshacer.')) return;
    try { await api(`/api/posts/${p.id}`, 'DELETE'); if (detail) router.push('/social/feed'); router.refresh(); } catch (e) { setMsg((e as Error).message); }
  }
  async function reportIt() {
    const reason = prompt('¿Por qué la reportas? (ofensiva, desnudo, spam…)');
    if (reason == null) return;
    try { await api('/api/report', 'POST', { postId: p.id, reason }); setMsg('Gracias, la revisaremos.'); } catch (e) { setMsg((e as Error).message); }
    setMenu(false);
  }
  async function block() {
    if (!confirm(`¿Bloquear a ${p.name}? No veréis las publicaciones del otro y dejaréis de seguiros.`)) return;
    try { await api(`/api/block/${p.userId}`, 'POST'); router.refresh(); } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <article className="card post-card stack" style={{ gap: '0.7rem' }}>
      <header className="row between" style={{ flexWrap: 'nowrap', gap: '0.6rem' }}>
        <Link href={`/u/${p.userId}`} className="row" style={{ gap: '0.6rem', flexWrap: 'nowrap', minWidth: 0 }}>
          <Avatar id={p.userId} className="avatar-sm" size={38} />
          <span style={{ minWidth: 0 }}><b>{p.name}</b><br /><span className="dim" style={{ fontSize: '0.8rem' }}>{ago(p.createdAt)}</span></span>
        </Link>
        <span className="row" style={{ gap: '0.4rem', flexWrap: 'nowrap' }}>
          <span className={`post-kind kind-${p.kind}`}>{k.emoji} {k.label}</span>
          <span style={{ position: 'relative' }}>
            <button type="button" className="btn btn-sm btn-ghost" aria-label="Opciones" onClick={() => setMenu(!menu)}>⋯</button>
            {menu && (
              <span className="post-menu card stack">
                {(mine || isAdmin) && <button type="button" className="btn btn-sm" onClick={remove}>🗑️ Borrar</button>}
                {!mine && <button type="button" className="btn btn-sm" onClick={reportIt}>🚩 Reportar</button>}
                {!mine && <button type="button" className="btn btn-sm" onClick={block}>⛔ Bloquear a {p.name}</button>}
              </span>
            )}
          </span>
        </span>
      </header>

      {p.mediaUrl && (p.mediaType === 'video'
        ? <video className="post-media" src={p.mediaUrl} controls playsInline preload="metadata" />
         : detail ? <img className="post-media" src={p.mediaUrl} alt={p.caption || `Foto de ${p.name}`} loading="lazy" />
          : <Link href={`/social/p/${p.id}`}><img className="post-media" src={p.mediaUrl} alt={p.caption || `Foto de ${p.name}`} loading="lazy" /></Link>)}

      {p.exercise && <span className="tag" style={{ width: 'fit-content' }}>🏋️ {p.exercise}</span>}
      {p.caption && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{p.caption}</p>}

      {p.kind === 'puntuame' && (
        <div className="stack post-rate" style={{ gap: '0.4rem' }}>
          <span><b className="num" style={{ fontSize: '1.4rem', color: '#ffd23f' }}>{p.rating != null ? String(p.rating).replace('.', ',') : '—'}</b>
            <span className="dim"> / 10 · {p.votes} {p.votes === 1 ? 'voto' : 'votos'}</span></span>
          {!mine && (
            <div className="rate-row" role="group" aria-label="Tu nota">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" className={`rate-btn${p.myScore === n ? ' on' : ''}`} onClick={() => rate(n)} aria-pressed={p.myScore === n}>{n}</button>
              ))}
            </div>
          )}
        </div>
      )}

      <footer className="row" style={{ gap: '0.5rem' }}>
        <button type="button" className={`btn btn-sm${p.liked ? ' liked' : ''}`} onClick={like} aria-pressed={p.liked}>{p.liked ? '❤️' : '🤍'} {p.likes}</button>
        <Link href={`/social/p/${p.id}`} className="btn btn-sm">💬 {p.comments}{p.kind === 'corrigeme' ? (p.comments ? ' correcciones' : ' · ¡corrígele!') : ''}</Link>
        {p.kind === 'corrigeme' && p.bestCommentId && <span className="tag" style={{ color: 'var(--good)' }}>✅ Resuelto</span>}
      </footer>
      {msg && <p className="dim" role="status" style={{ fontSize: '0.85rem' }}>{msg}</p>}
    </article>
  );
}
