'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconPlus } from './icons';

export function StartWorkout({ today, label = 'Empezar entrenamiento' }: { today: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    const res = await fetch('/api/workouts', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ date: today }),
    });
    if (res.ok) { const { workout } = await res.json(); router.push(`/entrenar/${workout.id}`); return; }
    setBusy(false);
  }
  return <button className="btn btn-primary" onClick={start} disabled={busy}><IconPlus />{busy ? 'Creando…' : label}</button>;
}
