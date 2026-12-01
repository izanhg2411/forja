'use client';
import { useRouter } from 'next/navigation';

export function ExercisePicker({ options, selected, metric }: { options: { id: number; name: string; sessions: number }[]; selected: number; metric: string }) {
  const router = useRouter();
  return (
    <div className="field" style={{ minWidth: 240 }}>
      <label htmlFor="ex-pick" className="sr-only">Ejercicio</label>
      <select id="ex-pick" className="input" value={selected} onChange={(e) => router.push(`/progreso?e=${e.target.value}&m=${metric}`, { scroll: false })}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.sessions} {o.sessions === 1 ? 'sesión' : 'sesiones'})</option>)}
      </select>
    </div>
  );
}
