'use client';
import { useEffect, useState } from 'react';

type Prefs = { retos: boolean; liga: boolean; peso: boolean };
type State = 'loading' | 'ios-install' | 'unsupported' | 'denied' | 'off' | 'on';

/** ¿Es un iPhone/iPad usando Safari normal (no la app añadida a la pantalla de inicio)? Ahí no hay avisos. */
export function iosNeedsInstall() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}
export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function keyBytes(base64: string) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration();
  return existing ?? navigator.serviceWorker.register('/sw.js');
}

const KINDS: { key: keyof Prefs; title: string; text: string }[] = [
  { key: 'retos', title: '🏁 Retos', text: 'Cuando te retan, aceptan tu reto o termina uno.' },
  { key: 'liga', title: '🏆 Liga semanal', text: 'Cuando alguien te adelanta y el resultado de cada semana.' },
  { key: 'peso', title: '⚖️ Toca pesarse', text: 'Un recordatorio si llevas 7 días sin pesarte.' },
];

/** Activar y elegir los avisos en el móvil (en la página de cuenta). */
export function NotificationSettings({ isDemo }: { isDemo: boolean }) {
  const [state, setState] = useState<State>('loading');
  const [prefs, setPrefs] = useState<Prefs>({ retos: true, liga: true, peso: true });
  const [msg, setMsg] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (iosNeedsInstall()) return setState('ios-install');
      if (!pushSupported()) return setState('unsupported');
      const res = await fetch('/api/push').then((r) => r.json()).catch(() => null);
      if (res?.prefs) setPrefs(res.prefs);
      if (Notification.permission === 'denied') return setState('denied');
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      setState(sub && Notification.permission === 'granted' ? 'on' : 'off');
    })();
  }, []);

  async function enable() {
    setBusy(true); setError(''); setMsg('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState(perm === 'denied' ? 'denied' : 'off'); return; }
      const { publicKey } = await fetch('/api/push').then((r) => r.json());
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
      const res = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
      if (!res.ok) { setError((await res.json().catch(() => ({}))).error ?? 'No se pudieron activar'); await sub.unsubscribe(); return; }
      setState('on'); setMsg('Avisos activados ✅');
      try { localStorage.setItem('ir-push-prompt', 'done'); } catch { /* sin almacenamiento */ }
    } catch {
      setError('No se pudieron activar los avisos en este dispositivo.');
    } finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true); setError(''); setMsg('');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/push', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState('off'); setMsg('Avisos desactivados en este dispositivo.');
    } finally { setBusy(false); }
  }

  async function test() {
    setError(''); setMsg('');
    const res = await fetch('/api/push/test', { method: 'POST' });
    if (res.ok) setMsg('Enviado. Debería llegarte en unos segundos.');
    else setError((await res.json().catch(() => ({}))).error ?? 'No se pudo enviar');
  }

  async function toggle(key: keyof Prefs, value: boolean) {
    setPrefs((p) => ({ ...p, [key]: value }));
    const res = await fetch('/api/push', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [key]: value }) });
    if (res.ok) setPrefs((await res.json()).prefs);
  }

  return (
    <section className="card stack" id="avisos" aria-labelledby="avisos-t" style={{ gap: '0.6rem', scrollMarginTop: '5.5rem' }}>
      <h2 id="avisos-t">🔔 Avisos en el móvil</h2>
      {isDemo ? <p className="muted">Crea una cuenta para recibir avisos.</p>
        : state === 'loading' ? <p className="dim">Cargando…</p>
          : state === 'ios-install' ? (
            <div className="stack" style={{ gap: '0.4rem' }}>
              <p className="muted">En iPhone los avisos solo funcionan con IronRivals añadida a la pantalla de inicio:</p>
              <ol style={{ paddingLeft: '1.2rem', lineHeight: 1.6 }}>
                <li>En Safari, toca <b>Compartir</b> (el cuadrado con la flecha ↑).</li>
                <li>Elige <b>Añadir a pantalla de inicio</b> y toca <b>Añadir</b>.</li>
                <li>Abre IronRivals desde el icono nuevo y toca la campana 🔔 de arriba.</li>
              </ol>
            </div>
          ) : state === 'unsupported' ? <p className="muted">Este navegador no admite avisos. Prueba con Chrome, Edge, Firefox o Safari actualizados.</p>
            : state === 'denied' ? (
              <p className="muted">Bloqueaste los avisos de IronRivals. Para activarlos: en iPhone, <b>Ajustes → Notificaciones → IronRivals</b>; en Android o el ordenador, toca el candado 🔒 junto a la dirección → <b>Notificaciones → Permitir</b>. Luego recarga esta página.</p>
            ) : state === 'off' ? (
              <>
                <p className="muted">Te avisamos cuando te reten, cuando alguien te adelante en la liga y cuando toque pesarse. Nada de spam.</p>
                <button className="btn btn-primary" style={{ width: 'fit-content' }} onClick={enable} disabled={busy}>{busy ? 'Activando…' : '🔔 Activar avisos'}</button>
              </>
            ) : (
              <>
                <div>
                  {KINDS.map((k) => (
                    <label key={k.key} className="switch">
                      <span><strong>{k.title}</strong><span className="dim" style={{ display: 'block', fontSize: '0.85rem' }}>{k.text}</span></span>
                      <input type="checkbox" role="switch" checked={prefs[k.key]} onChange={(e) => toggle(k.key, e.target.checked)} />
                    </label>
                  ))}
                </div>
                <div className="row" style={{ gap: '0.5rem' }}>
                  <button className="btn btn-sm" onClick={test}>Enviar un aviso de prueba</button>
                  <button className="btn btn-sm btn-ghost" onClick={disable} disabled={busy}>Desactivar en este dispositivo</button>
                </div>
              </>
            )}
      {error && <p className="error" role="alert">{error}</p>}
      {msg && <p className="dim" role="status">{msg}</p>}
    </section>
  );
}
