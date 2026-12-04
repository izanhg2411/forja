'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Avatar } from './Avatar';
import { GOALS, LEVELS, type Goal, type Level } from '@/lib/routine-library';

const WD = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
type Ex = string | { name: string; sets?: number; reps?: string };
type Lib = { slug: string; name: string; goal: Goal; level: Level; description: string; days: { weekday: number; title: string; exercises: Ex[] }[]; users: number; mine: boolean };
type Com = { ownerId: string; ownerName: string; name: string; users: number; creator: boolean; mine: boolean; days: { weekday: number; title: string; items: { name: string; sets: number; reps: string }[] }[] };
type Day = { weekday: number; title: string; items: { name: string; sets: number; reps: string }[] };

const people = (n: number) => n === 1 ? '1 persona la usa' : `${n} personas la usan`;

function Days({ days }: { days: Day[] }) {
  return (
    <div className="stack" style={{ gap: '0.6rem' }}>
      {days.map((d) => (
        <div key={d.weekday} className="routine-peek">
          <b>{WD[d.weekday - 1]}{d.title ? ` · ${d.title}` : ''}</b>
          <ol>{d.items.map((it, i) => <li key={i}>{it.name} <span className="dim num">{it.sets}×{it.reps}</span></li>)}</ol>
        </div>
      ))}
    </div>
  );
}

/** Elegir rutina: recomendadas según tu objetivo, días y nivel, las predeterminadas y las populares de la comunidad. */
export function RoutinePicker({ library, community, level, hasRoutine }: { library: Lib[]; community: Com[]; level: Level; hasRoutine: boolean }) {
  const router = useRouter();
  const [goal, setGoal] = useState<Goal | null>(null), [days, setDays] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null), [msg, setMsg] = useState('');

  const list = useMemo(() => library
    .filter((r) => (!goal || r.goal === goal) && (!days || r.days.length === days))
    .map((r) => ({ ...r, score: (r.level === level ? 2 : 0) + (r.users > 0 ? 1 : 0) }))
    .sort((a, b) => b.score - a.score), [library, goal, days, level]);
  const counts = [...new Set(library.map((r) => r.days.length))].sort();

  async function choose(key: string, body: object, name: string) {
    if (hasRoutine && !confirm(`¿Cambiar tu rutina por «${name}»? Tu rutina actual se sustituye (tus entrenos y marcas no se borran).`)) return;
    setBusy(key); setMsg('');
    const res = await fetch('/api/routine/elegir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(data.error ?? 'No se pudo poner la rutina'); setBusy(null); return; }
    router.push('/rutina?puesta=1'); router.refresh();
  }

  const libDays = (r: Lib): Day[] => r.days.map((d) => ({ weekday: d.weekday, title: d.title, items: d.exercises.map((x) => typeof x === 'string' ? { name: x, sets: 3, reps: '8-12' } : { name: x.name, sets: x.sets ?? 3, reps: x.reps ?? '8-12' }) }));

  return (
    <div className="stack" style={{ gap: '1.2rem' }}>
      {community.length > 0 && (
        <section className="stack" style={{ gap: '0.7rem' }}>
          <h2>🔥 Rutinas populares</h2>
          {community.map((c) => (
            <article key={c.ownerId} className="card stack routine-card" style={{ gap: '0.5rem' }}>
              <div className="row" style={{ gap: '0.6rem', flexWrap: 'nowrap' }}>
                <Avatar id={c.ownerId} className="avatar-sm" size={38} />
                <span style={{ minWidth: 0 }}><b>{c.name}</b><br /><span className="dim" style={{ fontSize: '0.85rem' }}>
                  {c.creator ? `De ${c.ownerName}, creador de IronRivals · ` : ''}{people(c.users)} · {c.days.length} días</span></span>
              </div>
              <div className="row" style={{ gap: '0.4rem' }}>
                <button type="button" className="btn btn-sm" onClick={() => setOpen(open === c.ownerId ? null : c.ownerId)}>{open === c.ownerId ? 'Ocultar' : '👀 Ver rutina'}</button>
                {c.mine ? <span className="tag">✅ La estás usando</span>
                  : <button type="button" className="btn btn-sm btn-primary" disabled={!!busy} onClick={() => choose(c.ownerId, { ownerId: c.ownerId }, c.name)}>{busy === c.ownerId ? 'Poniendo…' : 'Ponérmela'}</button>}
              </div>
              {open === c.ownerId && <Days days={c.days} />}
            </article>
          ))}
        </section>
      )}

      <section className="stack" style={{ gap: '0.7rem' }}>
        <h2>📚 Rutinas para ti</h2>
        <p className="dim" style={{ fontSize: '0.9rem' }}>Por tus entrenos te recomendamos nivel <b>{LEVELS[level]}</b>. Elige tu objetivo y cuántos días puedes entrenar.</p>
        <div className="row chips-scroll" style={{ gap: '0.4rem' }} role="group" aria-label="Objetivo">
          <button type="button" className={`btn btn-sm${!goal ? ' on' : ''}`} aria-pressed={!goal} onClick={() => setGoal(null)}>Todos</button>
          {(Object.keys(GOALS) as Goal[]).map((g) => <button key={g} type="button" className={`btn btn-sm${goal === g ? ' on' : ''}`} aria-pressed={goal === g} onClick={() => setGoal(goal === g ? null : g)}>{GOALS[g]}</button>)}
        </div>
        <div className="row" style={{ gap: '0.4rem' }} role="group" aria-label="Días por semana">
          <button type="button" className={`btn btn-sm${!days ? ' on' : ''}`} aria-pressed={!days} onClick={() => setDays(null)}>Cualquier día</button>
          {counts.map((n) => <button key={n} type="button" className={`btn btn-sm${days === n ? ' on' : ''}`} aria-pressed={days === n} onClick={() => setDays(days === n ? null : n)}>{n} días</button>)}
        </div>
        {list.length === 0 && <p className="card dim">No hay ninguna con esos filtros. Prueba con otro número de días.</p>}
        {list.map((r, i) => (
          <article key={r.slug} className={`card stack routine-card${i === 0 && r.level === level ? ' recommended' : ''}`} style={{ gap: '0.5rem' }}>
            {i === 0 && r.level === level && <span className="eyebrow" style={{ color: 'var(--accent)' }}>⭐ Recomendada para ti</span>}
            <b style={{ fontSize: '1.1rem' }}>{r.name}</b>
            <span className="row" style={{ gap: '0.3rem' }}>
              <span className="tag">{GOALS[r.goal]}</span><span className="tag">{LEVELS[r.level]}</span><span className="tag">{r.days.length} días</span>
              {r.users > 0 && <span className="tag" style={{ color: '#ffd23f' }}>🔥 {people(r.users)}</span>}
            </span>
            <p className="dim" style={{ fontSize: '0.9rem' }}>{r.description}</p>
            <div className="row" style={{ gap: '0.4rem' }}>
              <button type="button" className="btn btn-sm" onClick={() => setOpen(open === r.slug ? null : r.slug)}>{open === r.slug ? 'Ocultar' : '👀 Ver rutina'}</button>
              {r.mine ? <span className="tag">✅ La estás usando</span>
                : <button type="button" className="btn btn-sm btn-primary" disabled={!!busy} onClick={() => choose(r.slug, { slug: r.slug }, r.name)}>{busy === r.slug ? 'Poniendo…' : 'Ponérmela'}</button>}
            </div>
            {open === r.slug && <Days days={libDays(r)} />}
          </article>
        ))}
        {msg && <p className="error" role="alert">{msg}</p>}
      </section>
    </div>
  );
}
