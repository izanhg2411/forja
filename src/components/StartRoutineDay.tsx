'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconTrain } from './icons';

export function StartRoutineDay({ weekday, today, label = 'Empezar el de hoy', className = 'btn btn-primary' }: { weekday: number; today: string; label?: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    const res = await fetch(`/api/routine/days/${weekday}/start`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ date: today }) });
    if (res.ok) { const { workout } = await res.json(); router.push(`/entrenar/${workout.id}`); return; }
    setBusy(false);
  }
  return <button className={className} onClick={start} disabled={busy}><IconTrain />{busy ? 'Preparando…' : label}</button>;
}
