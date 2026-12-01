'use client';
import { useState } from 'react';

export function ImpersonationBanner({ name, admin }: { name: string; admin: string }) {
  const [busy, setBusy] = useState(false);
  async function back() {
    setBusy(true);
    const res = await fetch('/api/admin/volver', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    window.location.href = res.ok ? data.next : '/';
  }
  return (
    <div className="impersonation" role="status">
      <span>🛡️ Estás dentro de la cuenta de <strong>{name}</strong> como admin ({admin}). Todo lo que cambies se guarda en su cuenta.</span>
      <button className="btn btn-sm" disabled={busy} onClick={back}>{busy ? 'Volviendo…' : 'Volver a mi cuenta'}</button>
    </div>
  );
}
