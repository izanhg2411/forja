'use client';
import { upload } from '@vercel/blob/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, KINDS } from './PostCard';

type Kind = keyof typeof KINDS;
const HINT: Record<Kind, string> = {
  entreno: 'Enseña el entreno que acabas de terminar.',
  progreso: '«Ya se me nota la espalda», un antes y después…',
  puntuame: 'Los demás te ponen nota del 1 al 10 y verás la media.',
  tecnica: 'Enseña cómo haces un ejercicio o un agarre.',
  corrigeme: 'Pide que te corrijan la técnica. Luego marca la corrección que más te ayudó.',
};
const MAX_VIDEO_MB = 60;

/** Foto a JPEG de como mucho 1440 px de lado (sube rápido y ocupa poco). */
async function compress(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1440 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.85));
}
const toDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });

export function PostComposer({ userId, blob, askAge, exercises }: { userId: string; blob: boolean; askAge: boolean; exercises: { id: number; name: string }[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>('entreno');
  const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState(''), [exerciseId, setExerciseId] = useState(''), [ageOk, setAgeOk] = useState(false);
  const [busy, setBusy] = useState(false), [progress, setProgress] = useState<number | null>(null), [error, setError] = useState('');
  const isVideo = !!file?.type.startsWith('video/');

  function pick(f: File | undefined) {
    setError('');
    if (!f) return;
    if (f.type.startsWith('video/')) {
      if (!blob) return setError('La subida de vídeos aún no está activada.');
      if (f.size > MAX_VIDEO_MB * 1024 * 1024) return setError(`El vídeo pesa demasiado (máximo ${MAX_VIDEO_MB} MB). Recórtalo o grábalo en menos calidad.`);
    } else if (!f.type.startsWith('image/')) return setError('Elige una foto o un vídeo');
    if (preview) URL.revokeObjectURL(preview);
    setFile(f); setPreview(URL.createObjectURL(f));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      let mediaUrl: string | null = null, mediaType: 'image' | 'video' | null = null;
      if (file) {
        mediaType = isVideo ? 'video' : 'image';
        const data: Blob = isVideo ? file : await compress(file);
        if (blob) {
          const ext = isVideo ? (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') : 'jpg';
          const r = await upload(`posts/${userId}/${mediaType}.${ext}`, data, {
            access: 'public', handleUploadUrl: '/api/media/upload', contentType: isVideo ? file.type || 'video/mp4' : 'image/jpeg',
            multipart: data.size > 8 * 1024 * 1024, onUploadProgress: (p) => setProgress(Math.round(p.percentage)),
          });
          mediaUrl = r.url;
        } else mediaUrl = await toDataUrl(data);
      }
      const { id } = await api('/api/posts', 'POST', { kind, caption, mediaType, mediaUrl, exerciseId: exerciseId || null, ageOk: askAge ? ageOk : undefined });
      router.push(`/social/p/${id}`); router.refresh();
    } catch (err) { setError((err as Error).message || 'No se pudo publicar'); setBusy(false); setProgress(null); }
  }

  return (
    <form onSubmit={submit} className="card stack" style={{ gap: '0.9rem' }}>
      <div className="stack" style={{ gap: '0.4rem' }}>
        <p style={{ fontWeight: 700 }}>¿Qué quieres publicar?</p>
        <div className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }} role="radiogroup" aria-label="Tipo de publicación">
          {(Object.keys(KINDS) as Kind[]).map((x) => (
            <button key={x} type="button" role="radio" aria-checked={kind === x} className={`btn btn-sm post-kind-pick${kind === x ? ' on' : ''}`} onClick={() => setKind(x)}>{KINDS[x].emoji} {KINDS[x].label}</button>
          ))}
        </div>
        <p className="dim" style={{ fontSize: '0.85rem' }}>{HINT[kind]}</p>
      </div>

      <label className="post-drop">
        {preview ? (isVideo ? <video src={preview} className="post-media" controls playsInline muted /> : <img src={preview} alt="Vista previa" className="post-media" />)
          : <span className="stack" style={{ alignItems: 'center', justifyItems: 'center', gap: '0.3rem' }}><span style={{ fontSize: '2rem' }}>📷</span><b>Elegir foto{blob ? ' o vídeo' : ''}</b><span className="dim" style={{ fontSize: '0.8rem' }}>{blob ? `Vídeos hasta ${MAX_VIDEO_MB} MB` : 'Solo fotos por ahora'}</span></span>}
        <input type="file" accept={blob ? 'image/*,video/*' : 'image/*'} hidden onChange={(e) => pick(e.target.files?.[0])} aria-label="Foto o vídeo" />
      </label>
      {file && <button type="button" className="btn btn-sm" style={{ width: 'fit-content' }} onClick={() => { setFile(null); setPreview(null); }}>Quitar archivo</button>}

      {(kind === 'tecnica' || kind === 'corrigeme') && (
        <div className="field"><label htmlFor="pc-ex">Ejercicio</label>
          <select id="pc-ex" className="input" value={exerciseId} onChange={(e) => setExerciseId(e.target.value)}>
            <option value="">Sin ejercicio</option>
            {exercises.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select></div>
      )}
      <div className="field"><label htmlFor="pc-cap">Texto</label>
        <textarea id="pc-cap" className="input" rows={3} maxLength={1000} value={caption} onChange={(e) => setCaption(e.target.value)}
          placeholder={kind === 'puntuame' ? '¿Qué nota le dais al pecho?' : kind === 'corrigeme' ? '¿Bajo bien en la sentadilla?' : 'Cuéntalo…'} /></div>

      {askAge && <label className="row" style={{ gap: '0.5rem', flexWrap: 'nowrap' }}><input type="checkbox" checked={ageOk} onChange={(e) => setAgeOk(e.target.checked)} required /> Tengo 16 años o más</label>}
      <p className="dim" style={{ fontSize: '0.8rem' }}>Sin desnudos ni contenido ofensivo: se puede reportar y lo borraremos. Si tu cuenta es privada, solo lo verán tus seguidores.</p>
      <button className="btn btn-primary" disabled={busy}>{busy ? (progress != null ? `Subiendo… ${progress} %` : 'Publicando…') : 'Publicar'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
