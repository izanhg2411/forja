'use client';
import { useState } from 'react';
import type { Wrapped } from '@/lib/wrapped';

const n = (x: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(x);

/** Imagen vertical (1080×1920) del resumen, para stories de Instagram o TikTok. */
function draw(w: Wrapped) {
  const W = 1080, H = 1920, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const F = getComputedStyle(document.body).getPropertyValue('--display') || 'sans-serif';
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#2a1240'); bg.addColorStop(0.55, '#0e0f11'); bg.addColorStop(1, '#3a1a06');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  const text = (t: string, y: number, size: number, color = '#f1efe9', weight = 800) => {
    g.fillStyle = color;
    do g.font = `${weight} ${size--}px ${F}`; while (g.measureText(t).width > W - 220 && size > 20);
    g.fillText(t, W / 2, y);
  };
  const box = (y: number, h: number, color: string) => { g.fillStyle = color; g.beginPath(); g.roundRect(80, y, W - 160, h, 44); g.fill(); };

  text('IRONRIVALS WRAPPED', 170, 54, '#ff8a3d', 900);
  text(w.period.label.toUpperCase(), 250, 76);
  text(w.name, 320, 44, '#9aa0aa', 600);

  box(390, 300, 'rgba(255,138,61,0.16)');
  text('ENTRENOS', 470, 38, '#ff8a3d', 700);
  text(String(w.workouts), 610, 150);
  text(`${n(w.sets)} series · ${w.bestWeeks} semanas de racha`, 665, 34, '#c9ccd2', 600);

  box(720, 330, 'rgba(122,167,255,0.16)');
  text('PESO TOTAL LEVANTADO', 800, 38, '#7aa7ff', 700);
  text(`${n(w.volume)} kg`, 920, 110);
  text(`${w.equivalence.emoji} = ${n(w.equivalence.n)} ${w.equivalence.label}`, 1000, 44, '#f1efe9', 700);

  let y = 1080;
  if (w.prs) {
    box(y, 220, 'rgba(255,210,63,0.15)');
    text(`🏆 ${w.prs} ${w.prs === 1 ? 'RÉCORD PERSONAL' : 'RÉCORDS PERSONALES'}`, y + 90, 54, '#ffd23f');
    if (w.topPrs[0]) text(`${w.topPrs[0].exercise}: ${n(w.topPrs[0].weight)} kg × ${w.topPrs[0].reps}`, y + 165, 38, '#f1efe9', 600);
    y += 250;
  }
  if (w.improvement) {
    box(y, 220, 'rgba(74,222,128,0.14)');
    text(`📈 +${n(w.improvement.pct)}%`, y + 95, 72, '#4ade80');
    text(`en ${w.improvement.exercise}, donde más he mejorado`, y + 165, 36, '#c9ccd2', 600);
    y += 250;
  }
  if (w.percentile != null && y < 1700) text(`Más que el ${w.percentile}% de IronRivals 💪`, y + 60, 46, '#f1efe9', 700);
  text('¿Y tú cuánto levantas? · IRONRIVALS', 1830, 38, '#9aa0aa', 700);
  return new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/png'));
}

export function WrappedShare({ w }: { w: Wrapped }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function share() {
    setBusy(true); setError('');
    try {
      await document.fonts.ready;
      const file = new File([await draw(w)], `ironrivals-${w.period.key}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); URL.revokeObjectURL(a.href); }
    } catch { setError('No se pudo crear la imagen.'); }
    setBusy(false);
  }
  return (
    <div className="stack" style={{ justifyItems: 'center', gap: '0.4rem' }}>
      <button type="button" className="btn btn-primary" onClick={share} disabled={busy}>{busy ? 'Creando imagen…' : '📸 Compartir mi resumen'}</button>
      <p className="dim" style={{ fontSize: '0.82rem' }}>Se crea una imagen para subir a tus historias.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
