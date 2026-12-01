'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container empty" style={{ minHeight: '70dvh', alignContent: 'center' }}>
      <h1>Algo ha fallado</h1>
      <p>No se ha podido cargar esta pantalla. Puede ser un fallo de conexión.</p>
      <button className="btn btn-primary" onClick={reset}>Reintentar</button>
    </main>
  );
}
