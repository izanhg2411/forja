/**
 * Lo que se ve al instante al tocar otra pestaña, mientras llega la página del servidor.
 * Así el botón responde enseguida (la barra de arriba y la de abajo no se mueven).
 */
export default function Loading() {
  return (
    <div className="stack page-loading" aria-busy="true" aria-live="polite" style={{ gap: '1rem' }}>
      <span className="sr-only">Cargando…</span>
      <div className="sk sk-title" />
      <div className="sk sk-card" />
      <div className="sk sk-card" style={{ height: 140 }} />
      <div className="sk sk-card" style={{ height: 220 }} />
    </div>
  );
}
