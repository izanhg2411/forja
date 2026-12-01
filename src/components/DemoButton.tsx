'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconArrow } from './icons';

export function DemoButton({ className = 'btn btn-primary' }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setBusy(true); setError('');
    const res = await fetch('/api/auth/demo', { method: 'POST' });
    if (res.ok) { router.push('/entrenar'); router.refresh(); return; }
    setError((await res.json().catch(() => ({}))).error ?? 'No se pudo crear la demo');
    setBusy(false);
  }

  return (
    <span style={{ display: 'inline-grid', gap: '0.4rem' }}>
      <button className={className} onClick={start} disabled={busy}>
        {busy ? 'Preparando datos…' : <>Probar la demo <IconArrow /></>}
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </span>
  );
}
