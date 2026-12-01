'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function CopyRoutineButton({ userId, name, hasRoutine }: { userId: string; name: string; hasRoutine: boolean }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function copy() {
    setBusy(true); setMsg('');
    const res = await fetch(`/api/admin/usuarios/${userId}/rutina`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    setBusy(false); setConfirm(false);
    if (!res.ok) return setMsg(data.error ?? 'No se pudo copiar');
    setMsg(data.skipped ? `Hecho. ${data.skipped} ejercicios tuyos propios no se han copiado (él no los tiene).` : `Hecho: ${name} ya tiene tu rutina.`);
    router.refresh();
  }
  return (
    <div className="stack" style={{ gap: '0.4rem' }}>
      {confirm ? (
        <div className="row">
          <span className="muted" style={{ fontSize: '0.92rem' }}>{hasRoutine ? `Se sustituirá la rutina que tiene ${name}.` : `Se copiará tu rutina a ${name}.`}</span>
          <button className="btn btn-sm btn-primary" disabled={busy} onClick={copy}>{busy ? 'Copiando…' : 'Sí, ponérsela'}</button>
          <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>Cancelar</button>
        </div>
      ) : <div><button className="btn btn-sm" onClick={() => setConfirm(true)}>Ponerle mi rutina</button></div>}
      {msg && <p className="muted" role="status" style={{ fontSize: '0.92rem' }}>{msg}</p>}
    </div>
  );
}
