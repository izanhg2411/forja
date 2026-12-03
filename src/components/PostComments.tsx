'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar } from './Avatar';
import { ago, api } from './PostCard';

type C = { id: number; userId: string; name: string; parentId: number | null; body: string; createdAt: string };

/** Comentarios con respuestas. En «Corrígeme» el autor marca la mejor corrección, que sale arriba. */
export function PostComments({ postId, ownerId, kind, bestId, comments, meId, isAdmin }: { postId: number; ownerId: string; kind: string; bestId: number | null; comments: C[]; meId: string; isAdmin: boolean }) {
  const router = useRouter();
  const [text, setText] = useState(''), [replyTo, setReplyTo] = useState<C | null>(null);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const canBest = kind === 'corrigeme' && ownerId === meId;
  const roots = comments.filter((c) => !c.parentId).sort((a, b) => (a.id === bestId ? -1 : b.id === bestId ? 1 : a.id - b.id));
  const replies = (id: number) => comments.filter((c) => c.parentId === id);

  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('');
    try { await api(`/api/posts/${postId}/comments`, 'POST', { body: text, parentId: replyTo?.id ?? null }); setText(''); setReplyTo(null); router.refresh(); }
    catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  }
  async function act(fn: () => Promise<unknown>, ok?: string) {
    try { await fn(); if (ok) setMsg(ok); router.refresh(); } catch (err) { setMsg((err as Error).message); }
  }

  const one = (c: C, reply = false) => (
    <div key={c.id} className={`comment${c.id === bestId ? ' best' : ''}${reply ? ' reply' : ''}`}>
      <Link href={`/u/${c.userId}`}><Avatar id={c.userId} className="avatar-sm" size={reply ? 30 : 34} /></Link>
      <div className="stack" style={{ gap: '0.2rem', minWidth: 0 }}>
        {c.id === bestId && <span style={{ color: 'var(--good)', fontWeight: 800, fontSize: '0.85rem' }}>✅ Mejor corrección</span>}
        <span><Link href={`/u/${c.userId}`}><b>{c.name}</b></Link> <span className="dim" style={{ fontSize: '0.8rem' }}>{ago(c.createdAt)}</span></span>
        <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{c.body}</p>
        <span className="row comment-actions" style={{ gap: '0.8rem' }}>
          {!reply && <button type="button" onClick={() => { setReplyTo(c); document.getElementById('cm-text')?.focus(); }}>Responder</button>}
          {canBest && !reply && c.userId !== meId && <button type="button" onClick={() => act(() => api(`/api/posts/${postId}/best`, 'POST', { commentId: c.id === bestId ? null : c.id }))}>{c.id === bestId ? 'Quitar mejor corrección' : '✅ Mejor corrección'}</button>}
          {(c.userId === meId || ownerId === meId || isAdmin) && <button type="button" onClick={() => confirm('¿Borrar el comentario?') && act(() => api(`/api/comments/${c.id}`, 'DELETE'))}>Borrar</button>}
          {c.userId !== meId && <button type="button" onClick={() => { const r = prompt('¿Por qué lo reportas?'); if (r != null) act(() => api('/api/report', 'POST', { commentId: c.id, reason: r }), 'Gracias, lo revisaremos.'); }}>Reportar</button>}
        </span>
        {replies(c.id).map((r) => one(r, true))}
      </div>
    </div>
  );

  return (
    <section className="card stack" style={{ gap: '0.9rem' }}>
      <h2>{kind === 'corrigeme' ? '🛠️ Correcciones' : '💬 Comentarios'} <span className="dim">({comments.length})</span></h2>
      {roots.length === 0 && <p className="dim">{kind === 'corrigeme' ? 'Nadie le ha corregido aún. ¡Sé el primero!' : 'Aún no hay comentarios.'}</p>}
      <div className="stack" style={{ gap: '0.9rem' }}>{roots.map((c) => one(c))}</div>
      <form onSubmit={send} className="stack" style={{ gap: '0.5rem' }}>
        {replyTo && <span className="dim" style={{ fontSize: '0.85rem' }}>Respondiendo a {replyTo.name} · <button type="button" className="link-btn" onClick={() => setReplyTo(null)}>cancelar</button></span>}
        <textarea id="cm-text" className="input" rows={2} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)}
          placeholder={kind === 'corrigeme' ? 'Explica qué corregirías…' : 'Escribe un comentario…'} aria-label="Comentario" />
        <button className="btn btn-primary" disabled={busy || !text.trim()} style={{ width: 'fit-content' }}>{busy ? 'Enviando…' : 'Comentar'}</button>
        {msg && <p className="dim" role="status">{msg}</p>}
      </form>
    </section>
  );
}
