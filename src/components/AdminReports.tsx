'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from './PostCard';

type R = { id: number; reason: string; createdAt: string; postId: number | null; commentId: number | null; reporter: string; comment: string | null; commentPostId: number | null };

/** Reportes de publicaciones y comentarios: ver, borrar el contenido o descartar. */
export function AdminReports({ reports }: { reports: R[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  async function run(fn: () => Promise<unknown>) { try { await fn(); router.refresh(); } catch (e) { setMsg((e as Error).message); } }
  if (!reports.length) return <p className="muted">No hay reportes pendientes.</p>;
  return (
    <div className="stack" style={{ gap: '0.6rem' }}>
      {reports.map((r) => {
        const postId = r.postId ?? r.commentPostId;
        return (
          <div key={r.id} className="row between" style={{ gap: '0.6rem', padding: '0.5rem 0', borderBottom: '1px solid var(--line)' }}>
            <span style={{ minWidth: 0 }}>
              <b>{r.postId ? 'Publicación' : 'Comentario'}</b> · reportado por {r.reporter}<br />
              <span className="dim" style={{ fontSize: '0.85rem' }}>Motivo: {r.reason}</span>
              {r.comment && <><br /><span style={{ fontSize: '0.9rem' }}>«{r.comment}»</span></>}
            </span>
            <span className="row" style={{ gap: '0.4rem' }}>
              {postId && <Link href={`/social/p/${postId}`} className="btn btn-sm">Ver</Link>}
              <button type="button" className="btn btn-sm" onClick={() => confirm('¿Borrar ese contenido?') && run(async () => {
                await api(r.postId ? `/api/posts/${r.postId}` : `/api/comments/${r.commentId}`, 'DELETE');
                await api('/api/admin/reportes', 'POST', { ids: [r.id] });
              })}>🗑️ Borrar</button>
              <button type="button" className="btn btn-sm" onClick={() => run(() => api('/api/admin/reportes', 'POST', { ids: [r.id] }))}>Descartar</button>
            </span>
          </div>
        );
      })}
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
