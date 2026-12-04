'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { DemoButton } from './DemoButton';
import { Brand, Logo } from './icons';
import { UsernameField } from './UsernameField';

export function AuthForm({ mode }: { mode: 'entrar' | 'registro' }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [user, setUser] = useState('');
  const isLogin = mode === 'entrar';

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError('');
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(`/api/auth/${mode}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    if (res.ok) {
      const next = params.get('next');
      router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/entrenar');
      router.refresh();
      return;
    }
    setError((await res.json().catch(() => ({}))).error ?? 'Algo ha fallado');
    setBusy(false);
  }

  return (
    <main className="container" style={{ maxWidth: 440, padding: '3rem 0' }}>
      <Link href="/" className="logo" style={{ marginBottom: '2rem' }}><Logo className="logo-mark" /><Brand /></Link>
      <div className="card stack" style={{ padding: '1.6rem' }}>
        <h1 style={{ fontSize: '2rem' }}>{isLogin ? 'Entrar' : 'Crear cuenta'}</h1>
        <form className="stack" onSubmit={onSubmit} noValidate>
          {!isLogin && (
            <div className="field">
              <label htmlFor="name">Nombre</label>
              <input className="input" id="name" name="name" autoComplete="given-name" required minLength={2} maxLength={60} />
            </div>
          )}
          {!isLogin && <UsernameField value={user} onChange={setUser} />}
          <div className="field">
            <label htmlFor="email">Correo</label>
            <input className="input" id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <div className="row between"><label htmlFor="password">Contraseña</label>
              <button type="button" className="link-btn dim" style={{ fontSize: '0.85rem' }} onClick={() => setShow((v) => !v)} aria-pressed={show}>{show ? 'Ocultar' : 'Mostrar'}</button></div>
            <input className="input" id="password" name="password" type={show ? 'text' : 'password'} required
              minLength={isLogin ? 1 : 8} autoComplete={isLogin ? 'current-password' : 'new-password'}
              aria-describedby={isLogin ? undefined : 'pw-help'} />
            {!isLogin && <span id="pw-help" className="dim" style={{ fontSize: '0.85rem' }}>Mínimo 8 caracteres.</span>}
            {isLogin && <Link href="/recuperar" style={{ fontSize: '0.88rem', width: 'fit-content' }}>¿Has olvidado tu contraseña?</Link>}
          </div>
          {!isLogin && <p className="dim" style={{ fontSize: '0.85rem' }}>Al crear la cuenta aceptas las <Link href="/terminos">condiciones de uso</Link> y la <Link href="/privacidad">política de privacidad</Link>.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Un momento…' : isLogin ? 'Entrar' : 'Crear cuenta'}</button>
        </form>
        <p className="muted" style={{ fontSize: '0.95rem' }}>
          {isLogin ? <>¿No tienes cuenta? <Link href="/registro">Crea una</Link></> : <>¿Ya tienes cuenta? <Link href="/entrar">Entra</Link></>}
        </p>
      </div>
      <div className="row" style={{ justifyContent: 'center', marginTop: '1.5rem' }}>
        <span className="dim">¿Solo quieres verla?</span>
        <DemoButton className="btn btn-sm" />
      </div>
    </main>
  );
}
