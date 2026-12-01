'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type State = 'none' | 'pending' | 'following';

export function FollowButton({ userId, initial, isPrivate, followsMe }: { userId: string; initial: State; isPrivate: boolean; followsMe: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<State>(initial);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function act(action: 'follow' | 'unfollow') {
    setBusy(true); setError('');
    const res = await fetch(`/api/social/${userId}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false); setConfirm(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    setState(data.state);
    router.refresh();
  }

  return (
    <span className="stack" style={{ gap: '0.3rem', justifyItems: 'start' }}>
      {state === 'none' && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act('follow')}>{followsMe ? 'Seguir también' : 'Seguir'}</button>}
      {state === 'pending' && <button className="btn btn-sm" disabled={busy} onClick={() => act('unfollow')} title="Cancelar la solicitud">Solicitud enviada</button>}
      {state === 'following' && (confirm
        ? <span className="row" style={{ gap: '0.3rem' }}>
            <button className="btn btn-sm btn-danger" disabled={busy} onClick={() => act('unfollow')}>Dejar de seguir</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>No</button>
          </span>
        : <button className="btn btn-sm" onClick={() => setConfirm(true)}>Siguiendo ✓</button>)}
      {state === 'none' && isPrivate && <span className="dim" style={{ fontSize: '0.8rem' }}>Cuenta privada: tendrá que aceptarte</span>}
      {error && <span className="error" role="alert" style={{ fontSize: '0.85rem' }}>{error}</span>}
    </span>
  );
}
