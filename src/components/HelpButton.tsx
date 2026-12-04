'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Botón «?» flotante: escribir por la app, por correo, llamar o WhatsApp. */
export function HelpButton({ email, phone }: { email: string | null; phone: string | null }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open]);
  // en un entreno abierto no estorba al registro de series (va abajo)
  if (/^\/entrenar\/\d+/.test(path) && !open) return null;
  const subject = encodeURIComponent('Ayuda con IronRivals');
  return (
    <>
      <button type="button" className="help-fab" aria-label="Ayuda" aria-expanded={open} onClick={() => setOpen(!open)}>?</button>
      {open && (
        <>
          <div className="help-backdrop" onClick={() => setOpen(false)} />
          <div className="help-panel card stack" role="dialog" aria-label="Ayuda" style={{ gap: '0.6rem' }}>
            <div className="row between"><h2 style={{ fontSize: '1.2rem' }}>¿Necesitas ayuda?</h2>
              <button type="button" className="btn btn-sm btn-ghost" aria-label="Cerrar" onClick={() => setOpen(false)}>✕</button></div>
            <p className="dim" style={{ fontSize: '0.88rem' }}>Dudas, errores o ideas: elige cómo prefieres contactar.</p>
            <Link href="/contacto" className="btn help-opt" onClick={() => setOpen(false)}>💬 <span><b>Escribir por la app</b><small>Te respondo por correo</small></span></Link>
            {email && <a href={`mailto:${email}?subject=${subject}`} className="btn help-opt">📧 <span><b>Enviar un correo</b><small>{email}</small></span></a>}
            {phone && <a href={`https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent('Hola, tengo una duda sobre IronRivals: ')}`} target="_blank" rel="noopener noreferrer" className="btn help-opt">🟢 <span><b>WhatsApp</b><small>Respuesta más rápida</small></span></a>}
            {phone && <a href={`tel:${phone}`} className="btn help-opt">📞 <span><b>Llamar</b><small>{phone}</small></span></a>}
          </div>
        </>
      )}
    </>
  );
}
