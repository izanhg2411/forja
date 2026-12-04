'use client';
import { useState } from 'react';

const TOPICS = { duda: '❓ Duda', problema: '🐞 Problema o error', sugerencia: '💡 Sugerencia', otro: '✉️ Otro' } as const;
type Topic = keyof typeof TOPICS;

/** Formulario para escribir al creador de IronRivals. Llega a su panel de admin. */
export function ContactForm({ name = '', email = '' }: { name?: string; email?: string }) {
  const [f, setF] = useState({ name, email, topic: 'duda' as Topic, body: '', web: '' });
  const [busy, setBusy] = useState(false), [sent, setSent] = useState(false), [error, setError] = useState('');
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  async function send(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const res = await fetch('/api/contacto', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo enviar. Inténtalo de nuevo.');
    setSent(true);
  }

  if (sent) return (
    <div className="card stack" role="status" style={{ gap: '0.5rem', borderColor: 'var(--good)' }}>
      <h2>✅ Mensaje enviado</h2>
      <p className="muted">Gracias por escribir. Te responderé a <b>{f.email}</b> lo antes posible.</p>
      <button type="button" className="btn btn-sm" style={{ width: 'fit-content' }} onClick={() => { setSent(false); set('body', ''); }}>Enviar otro</button>
    </div>
  );

  return (
    <form onSubmit={send} className="card stack" style={{ gap: '0.9rem' }}>
      <div className="row" style={{ gap: '0.4rem' }} role="radiogroup" aria-label="Motivo">
        {(Object.keys(TOPICS) as Topic[]).map((t) => (
          <button key={t} type="button" role="radio" aria-checked={f.topic === t} className={`btn btn-sm${f.topic === t ? ' on' : ''}`} onClick={() => set('topic', t)}>{TOPICS[t]}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.7rem' }}>
        <div className="field"><label htmlFor="ct-name">Nombre</label><input id="ct-name" className="input" required maxLength={80} value={f.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></div>
        <div className="field"><label htmlFor="ct-email">Correo <span className="dim">(para responderte)</span></label><input id="ct-email" type="email" className="input" required maxLength={200} value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></div>
      </div>
      <div className="field"><label htmlFor="ct-body">Mensaje</label>
        <textarea id="ct-body" className="input" rows={6} required minLength={10} maxLength={3000} value={f.body} onChange={(e) => set('body', e.target.value)}
          placeholder={f.topic === 'problema' ? 'Qué pasó, en qué pantalla y desde qué móvil u ordenador…' : 'Escribe aquí…'} /></div>
      {/* trampa para bots: oculta para las personas */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.web} onChange={(e) => set('web', e.target.value)} style={{ position: 'absolute', left: '-9999px' }} />
      <p className="dim" style={{ fontSize: '0.8rem' }}>Tu nombre, correo y mensaje solo los lee el administrador para responderte. Nunca pongas contraseñas.</p>
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Enviando…' : 'Enviar mensaje'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
