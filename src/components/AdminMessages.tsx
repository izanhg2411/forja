'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type M = { id: number; name: string; email: string; topic: string; body: string; createdAt: string; read: boolean };
const T: Record<string, string> = { duda: '❓ Duda', problema: '🐞 Problema', sugerencia: '💡 Sugerencia', otro: '✉️ Otro' };
const dt = (iso: string) => new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });

/** Mensajes del formulario de contacto, con «Responder por correo». */
export function AdminMessages({ messages }: { messages: M[] }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  async function act(id: number, action: 'read' | 'unread' | 'delete') {
    if (action === 'delete' && !confirm('¿Borrar este mensaje?')) return;
    const res = await fetch('/api/admin/mensajes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, action }) });
    if (!res.ok) setErr((await res.json().catch(() => ({}))).error ?? 'No se pudo'); else router.refresh();
  }
  if (!messages.length) return <p className="muted">Aún no te ha escrito nadie.</p>;
  return (
    <div className="stack" style={{ gap: '0.7rem' }}>
      {messages.map((m) => (
        <article key={m.id} className="stack" style={{ gap: '0.35rem', padding: '0.7rem 0', borderBottom: '1px solid var(--line)', opacity: m.read ? 0.65 : 1 }}>
          <span className="row between" style={{ gap: '0.5rem' }}>
            <span>{!m.read && <span className="nav-badge" style={{ position: 'static', marginRight: '0.4rem' }}>nuevo</span>}<b>{m.name}</b> <span className="dim">· {T[m.topic] ?? m.topic} · {dt(m.createdAt)}</span></span>
          </span>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</p>
          <span className="row" style={{ gap: '0.4rem' }}>
            <a className="btn btn-sm btn-primary" href={`mailto:${m.email}?subject=${encodeURIComponent('Re: tu mensaje a IronRivals')}`} onClick={() => !m.read && act(m.id, 'read')}>✉️ Responder a {m.email}</a>
            <button type="button" className="btn btn-sm" onClick={() => act(m.id, m.read ? 'unread' : 'read')}>{m.read ? 'Marcar no leído' : 'Marcar leído'}</button>
            <button type="button" className="btn btn-sm" onClick={() => act(m.id, 'delete')}>🗑️</button>
          </span>
        </article>
      ))}
      {err && <p className="error">{err}</p>}
    </div>
  );
}
