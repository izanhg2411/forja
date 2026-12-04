'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { iosNeedsInstall, pushSupported } from './NotificationSettings';

const KEY = 'ir-push-prompt';

/** Tarjeta en Entrenar que invita a activar los avisos (o a instalar la app en iPhone). Se puede cerrar. */
export function PushPrompt() {
  const [kind, setKind] = useState<'install' | 'enable' | null>(null);

  useEffect(() => {
    (async () => {
      try { if (localStorage.getItem(KEY)) return; } catch { return; }
      if (iosNeedsInstall()) return setKind('install');
      if (!pushSupported() || Notification.permission === 'denied') return;
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (!sub || Notification.permission !== 'granted') setKind('enable');
    })();
  }, []);

  if (!kind) return null;
  const close = () => { try { localStorage.setItem(KEY, 'closed'); } catch { /* sin almacenamiento */ } setKind(null); };
  return (
    <section className="card row between" style={{ gap: '0.75rem', flexWrap: 'nowrap' }} aria-label="Avisos">
      <div style={{ minWidth: 0 }}>
        <strong>{kind === 'install' ? '📲 Instala IronRivals' : '🔔 Activa los avisos'}</strong>
        <p className="dim" style={{ fontSize: '0.88rem' }}>
          {kind === 'install' ? 'Añádela a la pantalla de inicio para abrirla como una app y recibir avisos de retos y de la liga.' : 'Entérate cuando te reten o te adelanten en la liga.'}
        </p>
      </div>
      <div className="row" style={{ gap: '0.3rem', flexWrap: 'nowrap' }}>
        <Link href="/cuenta#avisos" className="btn btn-sm btn-primary">{kind === 'install' ? 'Cómo' : 'Activar'}</Link>
        <button className="btn btn-sm btn-ghost" onClick={close} aria-label="Cerrar">✕</button>
      </div>
    </section>
  );
}
