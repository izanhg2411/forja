'use client';
import { useState } from 'react';
import type { WorkoutReview } from '@/db/schema';
import { scoreColor } from './ReviewCard';

type Next = { muscle: string; rank: string; color: string; weight: number; reps: number; exercise: string; eta: string | null } | null;

const kg = (n: number) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n);
const day = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

/** Dibuja la tarjeta vertical (1080×1920) para stories / TikTok. */
function draw(review: WorkoutReview, title: string, date: string, streak: number, next: Next) {
  const W = 1080, H = 1920, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const F = getComputedStyle(document.body).getPropertyValue('--display') || 'sans-serif';
  const col = scoreColor(review.score);
  g.fillStyle = '#0e0f11'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  // si no cabe (nombres de ejercicio largos), se reduce la letra hasta que quepa dentro de la tarjeta
  const text = (t: string, y: number, size: number, color = '#f1efe9', weight = 800) => {
    g.fillStyle = color;
    do g.font = `${weight} ${size--}px ${F}`; while (g.measureText(t).width > W - 240 && size > 20);
    g.fillText(t, W / 2, y);
  };
  // logo
  g.fillStyle = '#ff8a3d'; g.beginPath(); g.roundRect(W / 2 - 60, 150, 120, 120, 32); g.fill();
  g.strokeStyle = '#1a0d03'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(W / 2 - 32, 240); g.lineTo(W / 2 - 8, 214); g.lineTo(W / 2 + 8, 228); g.lineTo(W / 2 + 34, 194); g.moveTo(W / 2 + 12, 192); g.lineTo(W / 2 + 36, 192); g.lineTo(W / 2 + 36, 216); g.stroke();
  text((title || 'Entreno').toUpperCase(), 370, 64);
  text(day(date), 430, 40, '#9aa0aa', 600);
  // nota
  g.lineWidth = 34; g.strokeStyle = '#2b2f35'; g.beginPath(); g.arc(W / 2, 720, 220, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = col; g.beginPath(); g.arc(W / 2, 720, 220, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * review.score) / 10); g.stroke();
  text(String(review.score), 790, 210, col);
  text('/10', 1000, 56, '#9aa0aa', 700);
  text(review.headline, 1090, 52);
  // racha
  text(`🔥 ${streak} ${streak === 1 ? 'día' : 'días'} de racha`, 1240, 60, '#ff8a3d');
  // próxima subida
  if (next) {
    g.fillStyle = '#1f2127'; g.beginPath(); g.roundRect(90, 1340, W - 180, 330, 40); g.fill();
    text('MI PRÓXIMA SUBIDA', 1420, 40, '#9aa0aa', 700);
    text(`${next.rank.toUpperCase()} EN ${next.muscle.toUpperCase()}`, 1505, 66, next.color);
    text(`${next.exercise}: ${kg(next.weight)} kg × ${next.reps}`, 1570, 40, '#f1efe9', 600);
    if (next.eta) text(`📅 hacia el ${day(next.eta)}`, 1635, 42, '#ffd23f', 700);
  }
  text('IRONRIVALS · ¿y tú qué rango tienes?', 1800, 40, '#9aa0aa', 700);
  return new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/png'));
}

/** Botón «Compartir»: genera la imagen y abre el menú de compartir del móvil (o la descarga). */
export function ShareCard({ review, title, date }: { review: WorkoutReview; title: string; date: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function share() {
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/share');
      const data: { streak: number; next: Next } = r.ok ? await r.json() : { streak: 0, next: null };
      await document.fonts.ready;
      const file = new File([await draw(review, title, date, data.streak, data.next)], 'mi-entreno.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); URL.revokeObjectURL(a.href); }
    } catch { setError('No se pudo crear la imagen.'); }
    setBusy(false);
  }
  return (
    <div className="row" style={{ justifyContent: 'center', marginTop: '0.8rem' }}>
      <button type="button" className="btn btn-primary" onClick={share} disabled={busy}>{busy ? 'Creando imagen…' : '📸 Compartir mi entreno'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
