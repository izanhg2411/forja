'use client';
import { useState } from 'react';

/** Aviso en Entrenar mientras el correo no esté confirmado, con botón para reenviar el enlace. */
export function VerifyEmailCard({ email }: { email: string }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  async function resend() {
    setBusy(true);
    const res = await fetch('/api/auth/verificar', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? (data.already ? 'Tu correo ya estaba confirmado ✅' : '📬 Enviado. Mira tu bandeja (y spam).') : data.error ?? 'No se pudo enviar');
  }
  return (
    <section className="card stack" aria-label="Confirma tu correo" style={{ gap: '0.4rem' }}>
      <strong>✉️ Confirma tu correo</strong>
      <p className="dim" style={{ fontSize: '0.9rem' }}>Te mandamos un enlace a <b>{email}</b>. Así podrás recuperar la cuenta si olvidas la contraseña.</p>
      {msg ? <p className="dim" role="status" style={{ fontSize: '0.9rem' }}>{msg}</p>
        : <button className="btn btn-sm" style={{ width: 'fit-content' }} onClick={resend} disabled={busy}>{busy ? 'Enviando…' : 'Reenviar el enlace'}</button>}
    </section>
  );
}
