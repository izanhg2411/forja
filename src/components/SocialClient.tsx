'use client';
import { Avatar } from './Avatar';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Streak } from '@/lib/streak';
import { OnlineDot, StreakBadge } from './StreakBadge';

type Following = { id: string; name: string; username?: string | null; online: boolean; lastSeen: string; streak: Streak; streakText: string };
type Person = { id: string; name: string; username?: string | null };
type Result = { id: string; name: string; username?: string | null; isPrivate: boolean; state: 'none' | 'pending' | 'following' };

export function SocialClient({ initial }: { initial: { following: Following[]; requests: Person[]; sent: Person[] } }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/social/buscar?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) setResults((await res.json()).results);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function act(id: string, action: 'follow' | 'unfollow' | 'accept' | 'reject') {
    setError('');
    const res = await fetch(`/api/social/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    if (action === 'follow' || action === 'unfollow') setResults((r) => r?.map((x) => (x.id === id ? { ...x, state: data.state } : x)) ?? null);
    router.refresh();
  }

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <section className="card stack" style={{ gap: '0.7rem' }}>
        <label htmlFor="buscar" className="eyebrow">Buscar personas</label>
        <input id="buscar" className="input" type="search" placeholder="Escribe un nombre…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        {results && (results.length === 0 ? <p className="muted">Nadie con ese nombre.</p> : (
          <ul className="list" style={{ gap: 0 }}>
            {results.map((r) => (
              <li key={r.id} className="row between" style={{ borderTop: '1px solid var(--line)', padding: '0.5rem 0', flexWrap: 'nowrap' }}>
                <Link href={`/u/${r.id}`} className="row" style={{ gap: '0.6rem', flexWrap: 'nowrap', minWidth: 0, textDecoration: 'none' }}>
                  <Avatar id={r.id} />
                  <span>{r.name}{r.username && <span className="handle"> @{r.username}</span>} {r.isPrivate && <span title="Cuenta privada">🔒</span>}</span>
                </Link>
                {r.state === 'none' && <button className="btn btn-sm btn-primary" onClick={() => act(r.id, 'follow')}>Seguir</button>}
                {r.state === 'pending' && <button className="btn btn-sm" onClick={() => act(r.id, 'unfollow')}>Solicitud enviada</button>}
                {r.state === 'following' && <span className="muted" style={{ fontSize: '0.9rem' }}>Siguiendo</span>}
              </li>
            ))}
          </ul>
        ))}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {initial.requests.length > 0 && (
        <section className="card stack" style={{ gap: '0.5rem', borderColor: 'var(--accent)' }}>
          <h2 style={{ fontSize: '1.1rem' }}>Quieren seguirte <span className="badge">{initial.requests.length}</span></h2>
          {initial.requests.map((p) => (
            <div key={p.id} className="row between">
              <Link href={`/u/${p.id}`}><strong>{p.name}</strong>{p.username && <span className="handle"> @{p.username}</span>}</Link>
              <span className="row" style={{ gap: '0.4rem' }}>
                <button className="btn btn-sm btn-primary" onClick={() => act(p.id, 'accept')}>Aceptar</button>
                <button className="btn btn-sm btn-ghost" onClick={() => act(p.id, 'reject')}>Rechazar</button>
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="stack" style={{ gap: '0.7rem' }}>
        <h2>Siguiendo <span className="dim num" style={{ fontSize: '1rem' }}>{initial.following.length}</span></h2>
        {initial.following.length === 0 ? (
          <div className="card empty"><p>Aún no sigues a nadie. Búscalos arriba por su nombre.</p></div>
        ) : (
          <ul className="list">
            {initial.following.map((f) => (
              <li key={f.id}>
                <Link href={`/u/${f.id}`} className="card friend-item">
                  <Avatar id={f.id} />
                  <span style={{ minWidth: 0 }}>
                    <strong>{f.name}</strong>{f.username && <span className="handle"> @{f.username}</span>}
                    <span style={{ display: 'block' }}><OnlineDot online={f.online} label={f.lastSeen} /></span>
                    <span className="dim" style={{ display: 'block', fontSize: '0.82rem' }}>{f.streakText}</span>
                  </span>
                  <StreakBadge s={f.streak} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {initial.sent.length > 0 && (
        <section className="stack" style={{ gap: '0.4rem' }}>
          <h2 style={{ fontSize: '1rem', color: 'var(--muted)' }}>Solicitudes enviadas</h2>
          {initial.sent.map((p) => (
            <div key={p.id} className="row between card" style={{ padding: '0.6rem 0.9rem' }}>
              <span>{p.name} <span className="dim">· esperando respuesta</span></span>
              <button className="btn btn-sm btn-ghost" onClick={() => act(p.id, 'unfollow')}>Cancelar</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
