import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { getUser } from '@/lib/auth';
import { loadCoach, n, type VolumeStatus } from '@/lib/coach';
import { todayMadrid } from '@/lib/data';
import { longDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Tu coach' };

const VOL: Record<VolumeStatus, { label: string; color: string }> = {
  nada: { label: 'Sin series', color: 'var(--dim)' },
  poco: { label: 'Poco', color: 'var(--bad)' },
  mejorable: { label: 'Mejorable', color: '#f5c542' },
  bien: { label: 'Bien', color: 'var(--good)' },
  mucho: { label: 'Mucho', color: '#ff8a3d' },
};

const weeksFrom = (today: string, iso: string) => Math.max(1, Math.round((Date.parse(iso) - Date.parse(today)) / (7 * 86400000)));

export default async function CoachPage() {
  const user = (await getUser())!;
  const db = await getDb();
  const today = todayMadrid();
  const { report: r, bodyweightKnown } = await loadCoach(db, user.id, today);

  if (r.sessionsAnalyzed < 3) {
    return (
      <div className="stack" style={{ gap: '1.5rem' }}>
        <h1>Tu coach</h1>
        <div className="card empty"><p>Con 3 entrenamientos registrados empiezo a analizar tu progreso: cuándo subirás de rango, qué ejercicios se han estancado y qué músculos se quedan cortos.</p>
          <Link href="/entrenar" className="btn btn-primary">Ir a entrenar</Link></div>
      </div>
    );
  }
  const maxVol = Math.max(22, ...r.volume.map((v) => v.perWeek));

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div>
        <p className="eyebrow">Análisis de {r.sessionsAnalyzed} días de entreno</p>
        <h1>Tu coach</h1>
        <p className="muted">Lo calcula IronRivals con todo tu historial. Es orientativo: tú decides.</p>
      </div>

      {r.headline && <div className={`card coach-headline ${r.headline.tone}`} role="status">{r.headline.tone === 'good' ? '🎯 ' : '⚠️ '}{r.headline.text}</div>}

      <section className="card stack" aria-labelledby="h-ups">
        <h2 id="h-ups">Tu próxima subida de rango</h2>
        <p className="muted" style={{ fontSize: '0.88rem' }}>La serie exacta que te sube, con tus repeticiones de siempre, y cuándo llegarás si sigues a tu ritmo de las últimas 12 semanas (cuento como mucho un 2 % de mejora a la semana, para no prometer de más).</p>
        {!bodyweightKnown && <p className="muted" style={{ fontSize: '0.85rem' }}>Apunta tu peso en <Link href="/perfil/editar">tu perfil</Link> para que sea exacto.</p>}
        <ul className="coach-list">
          {r.ups.slice(0, 6).map((u) => (
            <li key={u.muscle}>
              <div className="row between" style={{ gap: '0.5rem' }}>
                <strong>{u.muscle}</strong>
                <span className="coach-ranks"><span style={{ color: u.from.color }}>{u.from.label}</span> → <span style={{ color: u.to.color }}>{u.to.label}</span></span>
              </div>
              <div>{u.exercise}: <strong className="num">{u.bodyweight ? 'lastre ' : ''}{n(u.target.weight)} kg × {u.target.reps}</strong>{u.missingKg > 0 && <span className="muted"> (+{n(u.missingKg)} kg sobre tu mejor serie así)</span>}</div>
              <div className="coach-bar" aria-hidden="true"><span style={{ width: `${Math.max(4, Math.min(100, 100 - u.gapPct * 400))}%`, background: u.to.color }} /></div>
              <div className="muted" style={{ fontSize: '0.85rem' }}>
                {u.eta ? <>📈 Subes {n(u.perWeek!)} kg de 1RM a la semana: llegarías hacia el <strong>{longDate(u.eta)}</strong> (unas {weeksFrom(today, u.eta)} semanas).</>
                  : u.perWeek != null && u.perWeek <= 0.1 ? <>Últimamente no progresa: revisa los estancamientos.</>
                  : <>Aún no hay datos suficientes para estimar la fecha.</>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {r.plateaus.length > 0 && (
        <section className="card stack" aria-labelledby="h-pl">
          <h2 id="h-pl">Estancamientos</h2>
          <ul className="coach-list">
            {r.plateaus.slice(0, 4).map((p) => (
              <li key={p.exercise}>
                <strong>{p.exercise}</strong>
                <div className="muted" style={{ fontSize: '0.88rem' }}>{p.sessions} sesiones sin superar tu mejor marca ({p.best.weight > 0 ? `${n(p.best.weight)} kg × ${p.best.reps}` : `${p.best.reps} repeticiones`}, el {longDate(p.since)}).</div>
                <div>💡 {p.advice}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.insights.length > 0 && (
        <section className="card stack" aria-labelledby="h-in">
          <h2 id="h-in">Equilibrio</h2>
          <ul className="coach-list">{r.insights.map((i) => <li key={i.text}>{i.kind === 'olvidado' ? '⏳ ' : '⚖️ '}{i.text}</li>)}</ul>
        </section>
      )}

      <section className="card stack" aria-labelledby="h-vol">
        <h2 id="h-vol">Series por músculo a la semana</h2>
        <p className="muted" style={{ fontSize: '0.88rem' }}>Media de las últimas 4 semanas. Para ganar músculo suele recomendarse entre 10 y 20 series semanales por músculo grande.</p>
        <div className="vol-grid">
          {r.volume.map((v) => (
            <div key={v.muscle} className="vol-row">
              <span>{v.muscle}</span>
              <div className="vol-track"><span className="vol-band" style={{ left: `${(10 / maxVol) * 100}%`, width: `${(10 / maxVol) * 100}%` }} /><span className="vol-fill" style={{ width: `${(v.perWeek / maxVol) * 100}%`, background: v.minor ? 'var(--dim)' : VOL[v.status].color }} /></div>
              <span className="num">{n(v.perWeek)}</span>
              <span className="vol-label" style={{ color: v.minor ? 'var(--dim)' : VOL[v.status].color }}>{v.minor && v.status !== 'bien' ? '—' : VOL[v.status].label}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: '0.8rem' }}>La franja clara marca 10–20 series. En antebrazo, aductores, core y gemelo no aviso: trabajan mucho de forma indirecta.</p>
      </section>
    </div>
  );
}
