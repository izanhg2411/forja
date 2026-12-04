'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Brand, Logo } from './icons';

/** Pedir el enlace para cambiar la contraseña (sin token) o elegir la nueva (con token). */
export function RecoverForm({ token }: { token?: string }) {
  const router = useRouter();
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false), [show, setShow] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError('');
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(token ? '/api/auth/restablecer' : '/api/auth/recuperar', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(token ? { ...body, token } : body),
    });
    setBusy(false);
    if (!res.ok) { setError((await res.json().catch(() => ({}))).error ?? 'Algo ha fallado'); return; }
    if (token) { router.push('/entrenar'); router.refresh(); } else setSent(true);
  }

  return (
    <main className="container" style={{ maxWidth: 440, padding: '3rem 0' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <div className="card stack" style={{ padding: '1.6rem' }}>
        <h1 style={{ fontSize: '2rem' }}>{token ? 'Nueva contraseña' : 'Recuperar cuenta'}</h1>
        {sent ? (
          <div className="stack" role="status">
            <p>📬 Si hay una cuenta con ese correo, te acabamos de mandar un enlace para elegir una contraseña nueva.</p>
            <p className="muted" style={{ fontSize: '0.92rem' }}>Caduca en 1 hora. Si no lo ves en un par de minutos, mira en <b>spam</b> o <b>promociones</b>.</p>
            <Link href="/entrar" className="btn" style={{ width: 'fit-content' }}>Volver a entrar</Link>
          </div>
        ) : (
          <form className="stack" onSubmit={onSubmit} noValidate>
            {token ? (
              <div className="field">
                <div className="row between"><label htmlFor="password">Contraseña nueva</label>
                  <button type="button" className="link-btn dim" style={{ fontSize: '0.85rem' }} onClick={() => setShow((v) => !v)} aria-pressed={show}>{show ? 'Ocultar' : 'Mostrar'}</button></div>
                <input className="input" id="password" name="password" type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={8} />
                <span className="dim" style={{ fontSize: '0.85rem' }}>Mínimo 8 caracteres. Se cerrará la sesión en tus otros dispositivos.</span>
              </div>
            ) : (
              <>
                <p className="muted">Escribe el correo de tu cuenta y te mandamos un enlace para elegir una contraseña nueva.</p>
                <div className="field">
                  <label htmlFor="email">Correo</label>
                  <input className="input" id="email" name="email" type="email" autoComplete="email" required />
                </div>
              </>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Un momento…' : token ? 'Guardar y entrar' : 'Mandarme el enlace'}</button>
          </form>
        )}
        {!sent && <p className="muted" style={{ fontSize: '0.95rem' }}>¿Te has acordado? <Link href="/entrar">Entra</Link></p>}
      </div>
    </main>
  );
}
