'use client';
import { useEffect, useState } from 'react';

/** Campo «Nombre de usuario» que comprueba mientras escribes si está libre (no se pueden repetir). */
export function UsernameField({ value, onChange, id = 'username', initial }: { value: string; onChange: (v: string) => void; id?: string; initial?: string | null }) {
  const [status, setStatus] = useState<{ free: boolean; error?: string } | null>(null);
  const clean = value.trim().replace(/^@/, '').toLowerCase();

  useEffect(() => {
    if (!clean || clean === initial) { setStatus(null); return; }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/auth/usuario?u=${encodeURIComponent(clean)}`, { signal: ctrl.signal })
        .then((r) => r.json()).then(setStatus).catch(() => {});
    }, 350);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [clean, initial]);

  return (
    <div className="field">
      <label htmlFor={id}>Nombre de usuario</label>
      <div className="input-prefix">
        <span aria-hidden="true">@</span>
        <input className="input" id={id} name="username" value={value} onChange={(e) => onChange(e.target.value.replace(/\s/g, '').toLowerCase())}
          autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={3} maxLength={21}
          aria-describedby={`${id}-help`} aria-invalid={status ? !status.free : undefined} />
      </div>
      <span id={`${id}-help`} role="status" style={{ fontSize: '0.85rem' }}
        className={status && !status.free ? 'error' : status?.free ? 'ok-text' : 'dim'}>
        {status && !status.free ? status.error : status?.free ? `✓ @${clean} está libre` : 'Así te encontrarán tus amigos. No se puede repetir: letras, números, punto y guion bajo.'}
      </span>
    </div>
  );
}
