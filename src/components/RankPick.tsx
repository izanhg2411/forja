'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { kg } from '@/lib/format';
import type { MuscleRank } from '@/lib/strength';

const day = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });

/** En tu perfil: elegir qué marca representa a cada músculo (o dejar que la elija la app). */
export function RankPick({ r }: { r: MuscleRank }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (r.options.length < 2 && r.chosen === 'auto') return null;
  async function change(value: string) {
    setBusy(true);
    await fetch('/api/perfil/marcas', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ muscle: r.muscle, exerciseId: value ? Number(value) : null }) });
    router.refresh();
    setBusy(false);
  }
  return (
    <select className="rank-pick" aria-label={`Marca que representa a ${r.muscle.toLowerCase()}`} disabled={busy}
      value={r.chosen === 'yo' ? String(r.best!.exerciseId) : ''} onChange={(e) => change(e.target.value)}>
      <option value="">Automático (mejor marca de peso libre)</option>
      {r.options.map((o) => (
        <option key={o.exerciseId} value={o.exerciseId}>{o.name} · {o.weight > 0 ? `${kg(o.weight)} kg × ` : ''}{o.reps}{o.date ? ` (${day(o.date)})` : ''} · {o.rank.label}{o.free ? '' : ' (máquina)'}</option>
      ))}
    </select>
  );
}
