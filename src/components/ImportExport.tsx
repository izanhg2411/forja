'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Summary = { workouts: number; withSets: number; sets: number; skipped: number; replaced?: number; newExercises: string[]; from: string | null; to: string | null; errors: string[]; errorCount: number; imported: boolean };

export function ImportExport() {
  const router = useRouter();
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState(false);

  async function send(dryRun: boolean, rep = replace) {
    setBusy(true); setError('');
    const res = await fetch('/api/importar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ csv, dryRun, replace: rep }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? 'No se pudo leer el archivo');
    setSummary(data);
    if (data.imported) router.refresh();
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    if (f.size > 3_000_000) return setError('El archivo es demasiado grande (máximo 3 MB)');
    setFileName(f.name); setSummary(null); setError('');
    setCsv(await f.text());
  }

  const fmt = (d: string | null) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');

  return (
    <section className="card stack" style={{ gap: '0.8rem' }}>
      <h2 style={{ fontSize: '1.1rem' }}>Importar y exportar</h2>
      <p className="muted" style={{ fontSize: '0.93rem' }}>
        Trae tu historial desde otra app o desde tus notas con un archivo CSV, o descarga todos tus entrenamientos.
      </p>
      <div><a className="btn btn-sm" href="/api/exportar" download>Descargar mis entrenamientos (CSV)</a></div>

      <div className="field">
        <label htmlFor="csv-file">Archivo CSV para importar</label>
        <input id="csv-file" type="file" accept=".csv,text/csv,text/plain" className="input" style={{ paddingTop: '0.6rem' }} onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      <details>
        <summary className="muted" style={{ cursor: 'pointer', fontSize: '0.9rem' }}>Formato del archivo</summary>
        <p className="dim" style={{ fontSize: '0.88rem', marginTop: '0.4rem' }}>
          Una fila por serie, con cabecera. Columnas: <code>fecha;entreno;ejercicio;grupo;material;peso_kg;reps;rpe;notas</code>.
          Fecha en AAAA-MM-DD o DD/MM/AAAA. Un día sin detalle se pone con el ejercicio vacío. Si un ejercicio no existe se crea como tuyo.
          Los entrenamientos que ya tengas (misma fecha y nombre) no se duplican.
        </p>
      </details>

      {csv && (
        <div className="row">
          <span className="muted" style={{ fontSize: '0.9rem' }}>{fileName} · {csv.split('\n').filter(Boolean).length - 1} filas</span>
          <button className="btn btn-sm" disabled={busy} onClick={() => send(true)}>{busy ? 'Revisando…' : 'Revisar'}</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {summary && (
        <div className="stack" style={{ gap: '0.5rem', padding: '0.9rem', borderRadius: 12, background: 'var(--bg-2)' }} role="status">
          {summary.imported ? (
            <p><strong>¡Importado!</strong> {summary.workouts} entrenamientos y {summary.sets} series.</p>
          ) : (
            <>
              <p>Se van a importar <strong>{summary.workouts} entrenamientos</strong> ({summary.withSets} con series, <strong>{summary.sets} series</strong>)
                {summary.from && <> del {fmt(summary.from)} al {fmt(summary.to)}</>}.</p>
              {summary.skipped > 0 && <p className="muted">{summary.skipped} ya los tienes y no se duplicarán.</p>}
              {(summary.replaced ?? 0) > 0 && <p className="error">Se borrarán {summary.replaced} entrenos que ya tienes en esas fechas y se volverán a crear con este archivo.</p>}
              {summary.newExercises.length > 0 && <p className="muted">Ejercicios nuevos que se crearán como tuyos: {summary.newExercises.join(', ')}.</p>}
              {summary.errorCount > 0 && (
                <div className="error">
                  <p>{summary.errorCount} filas con errores. Corrígelas y vuelve a subir el archivo:</p>
                  <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.2rem' }}>{summary.errors.map((e) => <li key={e}>{e}</li>)}</ul>
                </div>
              )}
              {summary.errorCount === 0 && (
                <label className="row" style={{ gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.9rem' }}>
                  <input type="checkbox" checked={replace} onChange={(e) => { setReplace(e.target.checked); send(true, e.target.checked); }} />
                  <span>Reemplazar los entrenos de esas fechas <span className="dim">(borra lo que ya haya esos días y lo vuelve a crear con este archivo; para corregir una importación)</span></span>
                </label>
              )}
              {summary.errorCount === 0 && summary.workouts > 0 && (
                <div><button className="btn btn-primary" disabled={busy} onClick={() => send(false)}>{busy ? 'Importando…' : `Importar ${summary.workouts} entrenamientos`}</button></div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
