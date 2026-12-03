'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Entrar o salir de la liga. */
export function LeagueJoin({ member }: { member: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function go() {
    if (member && !confirm('¿Salir de la liga? Perderás tu división y empezarás en Bronce si vuelves.')) return;
    setBusy(true); setError('');
    const res = await fetch('/api/liga', { method: member ? 'DELETE' : 'POST' });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    router.refresh();
  }
  return (
    <>
      <button type="button" className={member ? 'btn btn-sm btn-ghost' : 'btn btn-primary'} disabled={busy} onClick={go} style={{ justifySelf: member ? 'start' : 'center' }}>
        {member ? 'Salir de la liga' : '🏆 Entrar en la liga'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
