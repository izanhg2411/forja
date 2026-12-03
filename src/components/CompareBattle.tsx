'use client';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from './Avatar';

type Side = { label: string; color: string; level: number | null; best: string | null };
export type BattleRow = { m: string; a: Side; b: Side; lead: 0 | 1 | -1 };

const STEP_MS = 1300;

/** «Competición» músculo a músculo: se revela uno cada poco, con el marcador en directo y un ganador al final. */
export function CompareBattle({ rows, meId, otherId, otherName }: { rows: BattleRow[]; meId: string; otherId: string; otherName: string }) {
  // -1 = sin empezar (solo el botón); 0..n = músculos revelados; n = terminado (resultados)
  const [shown, setShown] = useState(-1);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const running = shown >= 0 && shown < rows.length;

  useEffect(() => {
    if (!running) return;
    timer.current = setInterval(() => setShown((s) => s + 1), STEP_MS);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [running]);

  const visible = shown < 0 ? [] : rows.slice(0, shown);
  const me = visible.filter((r) => r.lead === 1).length, him = visible.filter((r) => r.lead === -1).length;
  const last = shown > 0 ? rows[shown - 1] : null;
  const done = shown >= rows.length;
  const say = (r: BattleRow) => r.lead === -1 ? `¡Buah! ${otherName} te gana en ${r.m.toLowerCase()}`
    : r.lead === 1 ? `¡Toma! Le ganas a ${otherName} en ${r.m.toLowerCase()}` : `Empate en ${r.m.toLowerCase()}`;

  return (
    <section className="card stack battle" style={{ gap: '0.8rem' }}>
      {shown < 0 ? (
        <button type="button" className="btn btn-primary" onClick={() => setShown(0)}>⚔️ Empezar competición contra {otherName}</button>
      ) : (
        <div className="stack" style={{ gap: '0.5rem' }} aria-live="polite">
          <div className="battle-score">
            <span className="battle-player"><Avatar id={meId} className="avatar-sm" size={44} />Tú</span>
            <strong className="num">{me} – {him}</strong>
            <span className="battle-player"><Avatar id={otherId} className="avatar-sm" size={44} />{otherName}</span>
          </div>
          {done ? (<>
            <p className="eyebrow" style={{ textAlign: 'center' }}>Resultados</p>
            <p className={`battle-msg battle-end ${me > him ? 'win' : me < him ? 'lose' : ''}`}>
              {me > him ? `🏆 ¡Ganas tú ${me}–${him}!` : me < him ? `🏆 Gana ${otherName} ${him}–${me}` : `🤝 Empate a ${me}`}
            </p>
            <p style={{ textAlign: 'center', fontWeight: 700 }}>Vas por delante en <span style={{ color: 'var(--good)' }}>{me}</span> músculos y por detrás en <span style={{ color: 'var(--bad)' }}>{him}</span>{rows.length - me - him > 0 && <> · <span className="dim">{rows.length - me - him} empate{rows.length - me - him > 1 ? 's' : ''}</span></>}.</p>
          </>) : last ? (
            <p key={shown} className={`battle-msg ${last.lead === 1 ? 'win' : last.lead === -1 ? 'lose' : ''}`}>{say(last)}</p>
          ) : <p className="battle-msg dim">¡Que empiece!</p>}
          {done && <button type="button" className="btn btn-sm" style={{ width: 'fit-content', justifySelf: 'center' }} onClick={() => setShown(0)}>↻ Repetir</button>}
        </div>
      )}
      {visible.length > 0 && <div className="stack" style={{ gap: 0 }}>
        {visible.map(({ m, a, b, lead }, i) => (
          <div key={m} className={`compare-row${shown >= 0 && i === shown - 1 && !done ? ' battle-new' : ''}`} style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.5rem', padding: '0.45rem 0', borderBottom: '1px solid var(--line)', alignItems: 'center' }}>
            <span style={{ minWidth: 0 }}>
              <span style={{ color: a.color, fontWeight: lead === 1 ? 800 : 500 }}>{lead === 1 && '▲ '}{a.label}</span>
              {a.best && <><br /><span className="dim" style={{ fontSize: '0.75rem' }}>{a.best}</span></>}
            </span>
            <span className="dim" style={{ fontSize: '0.85rem', textAlign: 'center' }}>{m}</span>
            <span style={{ textAlign: 'right', minWidth: 0 }}>
              <span style={{ color: b.color, fontWeight: lead === -1 ? 800 : 500 }}>{b.label}{lead === -1 && ' ▲'}</span>
              {b.best && <><br /><span className="dim" style={{ fontSize: '0.75rem' }}>{b.best}</span></>}
            </span>
          </div>
        ))}
      </div>}
    </section>
  );
}
