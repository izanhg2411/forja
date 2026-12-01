'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Streak } from '@/lib/streak';
import { OnlineDot, StreakBadge } from './StreakBadge';

type Friend = { id: string; name: string; online: boolean; lastSeen: string; streak: Streak; streakText: string; lastWorkout: string | null; workouts: number };
type Person = { id: string; name: string };
type Result = { id: string; name: string; state: 'none' | 'sent' | 'received' | 'friends'; online: boolean };

export function FriendsClient({ initial }: { initial: { friends: Friend[]; received: Person[]; sent: Person[] } }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/amigos/buscar?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) setResults((await res.json()).results);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function act(id: string, action: 'add' | 'accept' | 'reject' | 'remove') {
    setError('');
    const res = await fetch(`/api/amigos/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    setResults((r) => r?.map((x) => (x.id === id ? { ...x, state: data.state } : x)) ?? null);
    router.refresh();
  }

  const label = { none: 'Añadir', sent: 'Solicitud enviada', received: 'Aceptar', friends: 'Amigos' } as const;

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <section className="card stack" style={{ gap: '0.7rem' }}>
        <label htmlFor="buscar" className="eyebrow">Buscar personas</label>
        <input id="buscar" className="input" type="search" placeholder="Escribe un nombre…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        {results && (results.length === 0
          ? <p className="muted">Nadie con ese nombre.</p>
          : <ul className="list" style={{ gap: 0 }}>
              {results.map((r) => (
                <li key={r.id} className="row between" style={{ borderTop: '1px solid var(--line)', padding: '0.5rem 0', flexWrap: 'nowrap' }}>
                  <span className="row" style={{ gap: '0.6rem', flexWrap: 'nowrap', minWidth: 0 }}>
                    <span className="avatar-sm" aria-hidden="true">{r.name[0]?.toUpperCase()}</span>
                    {r.state === 'friends' ? <Link href={`/amigos/${r.id}`}>{r.name}</Link> : <span>{r.name}</span>}
                  </span>
                  {r.state === 'friends' || r.state === 'sent'
                    ? <span className="muted" style={{ fontSize: '0.9rem' }}>{label[r.state]}</span>
                    : <button className={`btn btn-sm ${r.state === 'received' ? 'btn-primary' : ''}`} onClick={() => act(r.id, r.state === 'received' ? 'accept' : 'add')}>{label[r.state]}</button>}
                </li>
              ))}
            </ul>)}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {initial.received.length > 0 && (
        <section className="card stack" style={{ gap: '0.5rem', borderColor: 'var(--accent)' }}>
          <h2 style={{ fontSize: '1.1rem' }}>Solicitudes recibidas <span className="badge">{initial.received.length}</span></h2>
          {initial.received.map((p) => (
            <div key={p.id} className="row between">
              <strong>{p.name}</strong>
              <span className="row" style={{ gap: '0.4rem' }}>
                <button className="btn btn-sm btn-primary" onClick={() => act(p.id, 'accept')}>Aceptar</button>
                <button className="btn btn-sm btn-ghost" onClick={() => act(p.id, 'reject')}>Rechazar</button>
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="stack" style={{ gap: '0.7rem' }}>
        <h2>Tus amigos <span className="dim num" style={{ fontSize: '1rem' }}>{initial.friends.length}</span></h2>
        {initial.friends.length === 0 ? (
          <div className="card empty"><p>Aún no tienes amigos en Forja. Búscalos arriba por su nombre.</p></div>
        ) : (
          <ul className="list">
            {initial.friends.map((f) => (
              <li key={f.id}>
                <Link href={`/amigos/${f.id}`} className="card friend-item">
                  <span className="avatar-sm" aria-hidden="true">{f.name[0]?.toUpperCase()}</span>
                  <span style={{ minWidth: 0 }}>
                    <strong>{f.name}</strong>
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
              <button className="btn btn-sm btn-ghost" onClick={() => act(p.id, 'remove')}>Cancelar</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
