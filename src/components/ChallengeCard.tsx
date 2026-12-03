'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar } from './Avatar';
import type { ChallengeSide, ChallengeView } from '@/lib/challenges';

const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
const pct = (n: number | null) => (n == null ? '—' : `+${kg(n)}%`);
const day = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Side({ s, me, lead, max }: { s: ChallengeSide; me: boolean; lead: boolean; max: number }) {
  return (
    <div className={`ch-side${lead ? ' lead' : ''}`}>
      <Avatar id={s.id} className="avatar-sm" size={44} />
      <div style={{ minWidth: 0 }}>
        <b>{me ? 'Tú' : s.name}</b>{lead && ' 👑'}
        <div className="ch-bar"><span style={{ width: `${max > 0 && s.pct ? Math.max(4, (s.pct / max) * 100) : 0}%` }} /></div>
        <span className="dim" style={{ fontSize: '0.8rem' }}>
          {s.best ? <>PR inicial {kg(s.base ?? 0)} → ahora {kg(s.best.e1rm)} kg <span className="dim">({kg(s.best.weight)}×{s.best.reps})</span></> : 'Aún no ha hecho este ejercicio en el reto'}
        </span>
      </div>
      <b className="num ch-pct">{pct(s.pct)}</b>
    </div>
  );
}

/** Un reto: marcador en directo (% de mejora de cada uno) y botones para aceptar, rechazar o cancelar. */
export function ChallengeCard({ c }: { c: ChallengeView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function act(action: 'accept' | 'decline' | 'cancel') {
    setBusy(true); setError('');
    const res = await fetch(`/api/retos/${c.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    router.refresh();
  }
  const max = Math.max(c.me.pct ?? 0, c.other.pct ?? 0);
  const result = c.status === 'finished' ? (c.leader === 'me' ? '🏆 ¡Has ganado!' : c.leader === 'other' ? `${c.other.name} gana` : '🤝 Empate') : null;
  return (
    <article className={`card stack ch-card ch-${c.status}`} style={{ gap: '0.7rem' }}>
      <div className="row between" style={{ gap: '0.4rem' }}>
        <span><span className="eyebrow" style={{ display: 'block' }}>{c.status === 'pending' ? 'Reto pendiente' : c.status === 'finished' ? 'Reto terminado' : 'Reto en curso'}</span><b>🏋️ {c.exercise}</b></span>
        <span className="tag">{c.status === 'active' ? `⏳ ${c.daysLeft} ${c.daysLeft === 1 ? 'día' : 'días'}` : c.status === 'finished' ? `Terminó el ${day(c.endDate!)}` : `${c.weeks} semanas`}</span>
      </div>

      {c.status === 'pending' ? (
        <>
          <p className="muted">{c.mine ? <>Has retado a <b>{c.other.name}</b>. Esperando a que acepte.</> : <><b>{c.other.name}</b> te reta: <b>¿quién mejora más su PR en {c.weeks} semanas?</b></>}</p>
          <div className="row" style={{ gap: '0.5rem' }}>
            {c.mine ? <button type="button" className="btn btn-sm" disabled={busy} onClick={() => act('cancel')}>Cancelar reto</button>
              : <><button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => act('accept')}>⚔️ Aceptar</button>
                <button type="button" className="btn btn-sm" disabled={busy} onClick={() => act('decline')}>Rechazar</button></>}
          </div>
        </>
      ) : (
        <>
          {result && <p className="ch-result">{result}</p>}
          <Side s={c.me} me lead={c.leader === 'me'} max={max} />
          <Side s={c.other} me={false} lead={c.leader === 'other'} max={max} />
          {c.status === 'active' && <p className="dim" style={{ fontSize: '0.8rem' }}>Del {day(c.startDate!)} al {day(c.endDate!)}. Cuenta tu mejor serie (1RM estimado) frente a tu PR al empezar.</p>}
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </article>
  );
}
