'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function DeleteAccount() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  async function del() {
    const res = await fetch('/api/cuenta', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm: text }) });
    if (res.ok) { router.push('/'); router.refresh(); return; }
    setError((await res.json().catch(() => ({}))).error ?? 'No se pudo borrar');
  }
  return (
    <section className="card stack" style={{ gap: '0.7rem', borderColor: 'rgba(255,107,107,.35)' }}>
      <h2 style={{ fontSize: '1.1rem' }}>Borrar mi cuenta</h2>
      <p className="muted">Se borran para siempre tu cuenta, tus entrenamientos, tu rutina y tus ejercicios propios. No se puede deshacer.</p>
      {open ? (
        <div className="stack" style={{ gap: '0.5rem' }}>
          <label htmlFor="confirm" className="muted" style={{ fontSize: '0.9rem' }}>Escribe <strong>BORRAR</strong> para confirmar</label>
          <div className="row">
            <input id="confirm" className="input" style={{ maxWidth: 200 }} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
            <button className="btn btn-danger" style={{ borderColor: 'var(--bad)' }} disabled={text !== 'BORRAR'} onClick={del}>Borrar definitivamente</button>
            <button className="btn btn-ghost" onClick={() => { setOpen(false); setText(''); }}>Cancelar</button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      ) : <div><button className="btn btn-danger" onClick={() => setOpen(true)}>Quiero borrar mi cuenta</button></div>}
    </section>
  );
}
