'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { UsernameField } from './UsernameField';

export type ProfileValues = {
  name: string; username?: string | null; gender: 'hombre' | 'mujer' | 'otro' | null; birthDate: string | null; heightCm: number | null;
  weightKg: number | null; isPrivate: boolean; showBodyStats: boolean; gym?: string | null; avatar?: string | null; instagram?: string | null; tiktok?: string | null;
};

/** Formulario del perfil. En «bienvenida» pide también el peso y deja elegir pública o privada. */
/** Recorta la foto en cuadrado y la reduce a 1024 px (JPEG) en el propio móvil: nítida en pantallas de alta densidad y se guarda tal cual. */
async function smallPhoto(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height), c = document.createElement('canvas');
  const out = Math.min(1024, side); // nunca agrandar una foto pequeña
  c.width = c.height = out;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
  return c.toDataURL('image/jpeg', 0.86);
}

export function ProfileForm({ initial, mode, gyms = [] }: { initial: ProfileValues; mode: 'bienvenida' | 'editar'; gyms?: { name: string; count: number }[] }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const welcome = mode === 'bienvenida';
  const set = <K extends keyof ProfileValues>(k: K, val: ProfileValues[K]) => { setV((x) => ({ ...x, [k]: val })); setOk(false); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const body = welcome
      ? { gender: v.gender, birthDate: v.birthDate, heightCm: v.heightCm, weightKg: v.weightKg, isPrivate: v.isPrivate, showBodyStats: v.showBodyStats }
      : { name: v.name, ...(v.username && v.username !== initial.username ? { username: v.username } : {}), gender: v.gender, birthDate: v.birthDate || null, heightCm: v.heightCm || null, isPrivate: v.isPrivate, showBodyStats: v.showBodyStats, gym: v.gym ?? null, avatar: v.avatar ?? null, instagram: v.instagram ?? null, tiktok: v.tiktok ?? null };
    const res = await fetch(welcome ? '/api/perfil/bienvenida' : '/api/perfil', {
      method: welcome ? 'POST' : 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'No se pudo guardar');
    if (welcome) { router.push('/entrenar'); router.refresh(); return; }
    setOk(true);
    router.refresh();
  }

  return (
    <form className="card stack" onSubmit={save} noValidate>
      {!welcome && (
        <div className="field"><label htmlFor="pf-name">Nombre</label>
          <input id="pf-name" className="input" value={v.name} maxLength={60} onChange={(e) => set('name', e.target.value)} /></div>
      )}
      {!welcome && <UsernameField id="pf-username" value={v.username ?? ''} initial={initial.username} onChange={(u) => set('username', u)} />}
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label" style={{ fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '0.35rem' }}>Género (para el dibujo del cuerpo y los rangos)</legend>
        <div className="choice">
          {(['hombre', 'mujer', 'otro'] as const).map((g) => (
            <label key={g}><input type="radio" name="gender" checked={v.gender === g} onChange={() => set('gender', g)} /><span>{g === 'hombre' ? 'Hombre' : g === 'mujer' ? 'Mujer' : 'Otro'}</span></label>
          ))}
        </div>
      </fieldset>
      <div style={{ display: 'grid', gridTemplateColumns: welcome ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: '0.7rem' }}>
        <div className="field"><label htmlFor="pf-birth">Fecha de nacimiento</label>
          <input id="pf-birth" type="date" className="input" value={v.birthDate ?? ''} onChange={(e) => set('birthDate', e.target.value || null)} /></div>
        <div className="field"><label htmlFor="pf-height">Altura (cm)</label>
          <input id="pf-height" className="input num" inputMode="numeric" value={v.heightCm ?? ''} onChange={(e) => set('heightCm', e.target.value ? Number(e.target.value) : null)} /></div>
        {welcome && (
          <div className="field"><label htmlFor="pf-weight">Peso (kg)</label>
            <input id="pf-weight" className="input num" inputMode="decimal" value={v.weightKg ?? ''} onChange={(e) => set('weightKg', e.target.value ? Number(e.target.value.replace(',', '.')) : null)} /></div>
        )}
      </div>
      {!welcome && (
        <div className="row" style={{ gap: '0.9rem', alignItems: 'center' }}>
          {v.avatar ? <img src={v.avatar} alt="Tu foto" width={64} height={64} style={{ borderRadius: '50%', objectFit: 'cover' }} />
            : <span className="avatar-lg" style={{ width: 64, height: 64, fontSize: '1.6rem' }} aria-hidden="true">{v.name?.[0]?.toUpperCase()}</span>}
          <label className="btn btn-sm" style={{ cursor: 'pointer' }}>📷 {v.avatar ? 'Cambiar foto' : 'Poner foto'}
            <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) set('avatar', await smallPhoto(f)); }} /></label>
          {v.avatar && <button type="button" className="btn btn-sm" onClick={() => set('avatar', null)}>Quitar</button>}
        </div>
      )}
      {!welcome && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
          <div className="field"><label htmlFor="pf-ig">Instagram</label><input id="pf-ig" className="input" placeholder="@usuario" maxLength={31} value={v.instagram ?? ''} onChange={(e) => set('instagram', e.target.value || null)} /></div>
          <div className="field"><label htmlFor="pf-tt">TikTok</label><input id="pf-tt" className="input" placeholder="@usuario" maxLength={31} value={v.tiktok ?? ''} onChange={(e) => set('tiktok', e.target.value || null)} /></div>
        </div>
      )}
      {!welcome && (
        <div className="field"><label htmlFor="pf-gym">Tu gimnasio <span className="dim">(para el ranking de tu gym; vacío = no sales)</span></label>
          <input id="pf-gym" className="input" list="pf-gyms" maxLength={60} placeholder="Ej.: McFit Bilbao" value={v.gym ?? ''} onChange={(e) => set('gym', e.target.value || null)} />
          <datalist id="pf-gyms">{gyms.map((g) => <option key={g.name} value={g.name} />)}</datalist>
          {v.gym?.trim() && (() => {
            const k = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
            const hit = gyms.find((g) => k(g.name) === k(v.gym!));
            const self = hit && k(initial.gym ?? '') === k(hit.name) ? 1 : 0;
            const others = (hit?.count ?? 0) - self;
            return <p className="dim gym-check" style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>
              {others > 0 ? `✓ ${hit!.name}: ya ${others === 1 ? 'hay 1 persona' : `hay ${others} personas`} en este gimnasio` : 'Gimnasio nuevo: serás el primero (revisa que esté bien escrito)'}</p>;
          })()}</div>
      )}

      <div>
        <label className="switch">
          <span><strong>Cuenta privada</strong><span className="dim" style={{ display: 'block', fontSize: '0.85rem' }}>
            {v.isPrivate ? 'Solo te ven quienes aceptes como seguidores.' : 'Cualquiera puede seguirte y ver tu perfil y tus entrenamientos.'}</span></span>
          <input type="checkbox" role="switch" checked={v.isPrivate} onChange={(e) => set('isPrivate', e.target.checked)} />
        </label>
        <label className="switch">
          <span><strong>Mostrar edad, altura y peso en mi perfil</strong><span className="dim" style={{ display: 'block', fontSize: '0.85rem' }}>
            El dibujo del cuerpo y los rangos se ven siempre; estos datos, solo si lo activas.</span></span>
          <input type="checkbox" role="switch" checked={v.showBodyStats} onChange={(e) => set('showBodyStats', e.target.checked)} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {ok && <p role="status" style={{ color: 'var(--good)' }}>Guardado.</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : welcome ? 'Empezar' : 'Guardar cambios'}</button>
    </form>
  );
}
