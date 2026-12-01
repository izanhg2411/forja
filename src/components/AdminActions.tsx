'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Acciones del admin sobre un usuario: entrar en su cuenta (para editar lo que haga falta) y borrarla. */
export function AdminActions({ userId, name, canEnter }: { userId: string; name: string; canEnter: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function enter(next: string) {
    setBusy(true); setError('');
    const res = await fetch(`/api/admin/usuarios/${userId}/entrar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ next }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(false); return setError(data.error ?? 'No se pudo'); }
    window.location.href = data.next; // recarga completa: cambia la sesión
  }
  async function remove() {
    setBusy(true); setError('');
    const res = await fetch(`/api/admin/usuarios/${userId}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm: text }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo');
    router.push('/admin');
    router.refresh();
  }

  return (
    <section className="card stack" style={{ gap: '0.7rem', borderColor: '#3a3f47' }} aria-label="Acciones de admin">
      <h2 style={{ fontSize: '1.05rem' }}>Acciones de admin</h2>
      {canEnter ? (
        <>
          <p className="muted" style={{ fontSize: '0.88rem' }}>Entra en su cuenta para cambiar lo que necesites (rutina, entrenamientos, datos). Verás un aviso arriba y podrás volver a la tuya con un toque. Mientras estés dentro no le aparecerá como conectado.</p>
          <div className="row" style={{ gap: '0.4rem' }}>
            <button className="btn btn-sm" disabled={busy} onClick={() => enter('/rutina')}>Editar su rutina</button>
            <button className="btn btn-sm" disabled={busy} onClick={() => enter('/historial')}>Ver o editar sus entrenamientos</button>
            <button className="btn btn-sm" disabled={busy} onClick={() => enter('/perfil/editar')}>Editar su perfil</button>
          </div>
        </>
      ) : <p className="muted" style={{ fontSize: '0.88rem' }}>Es admin: no se puede entrar en su cuenta ni borrarla desde aquí.</p>}
      {canEnter && (del ? (
        <div className="stack" style={{ gap: '0.4rem' }}>
          <label htmlFor="del-confirm" className="muted" style={{ fontSize: '0.88rem' }}>Se borrarán su cuenta y todos sus datos para siempre. Escribe <strong>{name}</strong> para confirmar:</label>
          <div className="row">
            <input id="del-confirm" className="input" style={{ maxWidth: 240 }} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
            <button className="btn btn-danger" style={{ borderColor: 'var(--bad)' }} disabled={busy || text.trim() !== name} onClick={remove}>Borrar cuenta</button>
            <button className="btn btn-ghost" onClick={() => { setDel(false); setText(''); }}>Cancelar</button>
          </div>
        </div>
      ) : <div><button className="btn btn-sm btn-danger" onClick={() => setDel(true)}>Borrar su cuenta…</button></div>)}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
