import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { BodyFigure } from '@/components/BodyFigure';
import { FollowButton } from '@/components/FollowButton';
import { RankChip, RankLegend } from '@/components/RankLegend';
import { OnlineDot, StreakBadge, streakMessage } from '@/components/StreakBadge';
import { TrainingCalendar } from '@/components/TrainingCalendar';
import { WorkoutDetails } from '@/components/WorkoutDetails';
import { getUser } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { kg } from '@/lib/format';
import { loadProfile } from '@/lib/profile';
import { loadCoach } from '@/lib/coach';
import { listPosts } from '@/lib/posts';
import { KINDS } from '@/lib/post-kinds';
import { NextRankUp } from '@/components/NextRankUp';
import { RANKS } from '@/lib/strength';

export const metadata: Metadata = { title: 'Perfil' };

const GENDER = { hombre: 'Hombre', mujer: 'Mujer', otro: 'Otro' } as const;

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = (await getUser())!;
  const today = todayMadrid();
  const db = await getDb();
  const p = await loadProfile(db, me, id, today);
  if (!p) notFound();
  const myUps = p.isMe ? (await loadCoach(db, me.id, today)).report.ups : [];
  const c = p.content;
  const userPosts = c ? await listPosts(db, me, { userId: p.id, limit: 30 }) : [];
  const overall = c?.strength.overall?.rank;
  const ring = overall?.color ?? RANKS[0].color;

  return (
    <div className="stack" style={{ gap: '1.3rem' }}>
      {p.avatar && <a id="foto" href="#" className="photo-view" aria-label="Cerrar la foto"><img src={`/api/avatar/${p.id}`} alt={`Foto de ${p.name}`} /></a>}
      <section className="card stack" style={{ gap: '1rem' }}>
        <div className="profile-head">
          {p.avatar
            ? <a href="#foto" aria-label="Ver la foto en grande"><img src={`/api/avatar/${p.id}`} alt="" className="avatar-lg" style={{ borderColor: ring, objectFit: 'cover', padding: 0 }} /></a>
            : <span className="avatar-lg" style={{ borderColor: ring, color: ring, background: ring + '1f' }} aria-hidden="true">{p.name[0]?.toUpperCase()}</span>}
          <div className="stack" style={{ gap: '0.35rem' }}>
            <div className="row" style={{ gap: '0.5rem' }}>
              <h1 style={{ fontSize: '1.9rem' }}>{p.name}</h1>{p.username && <p className="handle" style={{ margin: 0 }}>@{p.username}</p>}
              {p.isPrivate && <span className="tag" title="Cuenta privada">🔒 Privada</span>}
              {overall && <RankChip label={`Rango ${overall.label}`} color={overall.color} />}
            </div>
            {c && <OnlineDot online={c.online} label={c.lastSeen} />}
            {!p.isMe && p.followsMe && <span className="tag" style={{ width: 'fit-content' }}>Te sigue</span>}
            {(p.instagram || p.tiktok) && <span className="row social-links" style={{ gap: '0.5rem', fontSize: '0.9rem' }}>
              {p.instagram && <a href={`https://instagram.com/${p.instagram}`} target="_blank" rel="noopener noreferrer">📸 @{p.instagram}</a>}
              {p.tiktok && <a href={`https://www.tiktok.com/@${p.tiktok}`} target="_blank" rel="noopener noreferrer">🎵 @{p.tiktok}</a>}
            </span>}
          </div>
        </div>
        <div className="row between">
          <div className="counts">
            <span><b>{c ? c.totals.workouts : '—'}</b><small>entrenos</small></span>
            {p.visible ? <Link href={`/u/${p.id}/seguidores`}><b>{p.counts.followers}</b><small>seguidores</small></Link> : <span><b>{p.counts.followers}</b><small>seguidores</small></span>}
            {p.visible ? <Link href={`/u/${p.id}/siguiendo`}><b>{p.counts.following}</b><small>siguiendo</small></Link> : <span><b>{p.counts.following}</b><small>siguiendo</small></span>}
          </div>
          {p.isMe ? <span className="row" style={{ gap: '0.4rem' }}><Link href="/perfil/editar" className="btn btn-sm">Editar perfil</Link><Link href="/cuenta" className="btn btn-sm">⚙️ Cuenta y avisos</Link></span>
            : <span className="row" style={{ gap: '0.4rem' }}>
              {c && <Link href={`/u/${p.id}/comparar`} className="btn btn-sm">⚔️ Comparar</Link>}
              {c && !me.isDemo && p.state === 'following' && <Link href={`/social/retos?con=${p.id}#nuevo`} className="btn btn-sm">🏁 Retar</Link>}
              {!me.isDemo && <FollowButton userId={p.id} initial={p.state} isPrivate={p.isPrivate} followsMe={p.followsMe} />}
            </span>}
        </div>
        {c?.stats && (c.stats.age || c.stats.heightCm || c.stats.weightKg) && (
          <div className="stat-chips">
            {c.stats.gender && <span>{GENDER[c.stats.gender]}</span>}
            {c.stats.age != null && <span>{c.stats.age} años</span>}
            {c.stats.heightCm && <span>{c.stats.heightCm} cm</span>}
            {c.stats.weightKg && <span>{kg(c.stats.weightKg)} kg</span>}
            {p.isMe && <span className="dim">{c.showBodyStats ? 'Visibles para quien vea tu perfil' : 'Solo los ves tú'}</span>}
          </div>
        )}
      </section>

      {!c ? (
        <div className="card empty">
          <p style={{ fontSize: '1.6rem' }}>🔒</p>
          <p><strong>Esta cuenta es privada.</strong></p>
          <p>Síguela para ver sus entrenamientos, su rutina, su racha y su cuerpo con los rangos.</p>
        </div>
      ) : (
        <>
          {(userPosts.length > 0 || p.isMe) && (
            <section className="card stack" aria-labelledby="publis" style={{ gap: '0.8rem' }}>
              <div className="row between"><h2 id="publis">Publicaciones</h2>{p.isMe && <Link href="/social/publicar" className="btn btn-sm">＋ Publicar</Link>}</div>
              {userPosts.length === 0 ? <p className="dim">Aún no has publicado nada. Sube tu entreno, tu progreso o pide que te corrijan la técnica.</p> : (
                <div className="post-grid">
                  {userPosts.map((x) => (
                    <Link key={x.id} href={`/social/p/${x.id}`} className="post-thumb" aria-label={`${KINDS[x.kind].label}: ${x.caption || 'ver publicación'}`}>
                      {x.mediaType === 'video' ? <video src={`${x.mediaUrl}#t=0.1`} muted playsInline preload="metadata" />
                        : x.mediaUrl ? <img src={x.mediaUrl} alt="" loading="lazy" /> : <span className="post-thumb-text">{x.caption}</span>}
                      <span className="post-thumb-kind">{KINDS[x.kind].emoji}{x.mediaType === 'video' ? ' ▶' : ''}</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}
          <section className="card stack" aria-labelledby="cuerpo">
            <div className="row between">
              <h2 id="cuerpo">Cuerpo y rangos</h2>
              {overall && <RankChip label={`Global: ${overall.label}`} color={overall.color} />}
            </div>
            <div className="body-grid">
              <BodyFigure body={c.body} ranks={c.strength.ranks} />
              <RankLegend ranks={c.strength.ranks} editable={p.isMe} />
            </div>
            {p.isMe && <NextRankUp ups={myUps} today={today} />}
            <p className="dim" style={{ fontSize: '0.8rem' }}>
              Cada músculo toma el rango de su mejor marca con peso libre (o la que elijas), en 1RM estimado respecto al peso corporal{c.body.gender ? ' y al género' : ''}. Es orientativo: las máquinas cambian mucho entre gimnasios.
              {c.strength.estimatedBodyweight && (p.isMe ? <> Falta tu peso: <Link href="/perfil/editar">añádelo</Link> para que los rangos sean exactos.</> : ' Sin peso corporal, se usa uno aproximado.')}
            </p>
          </section>

          <section className="card stack" style={{ gap: '0.8rem' }}>
            <div className="row between"><h2>Racha</h2><StreakBadge s={c.streak} /></div>
            <p className="muted" style={{ fontSize: '0.92rem' }}>{streakMessage(c.streak, p.isMe, today)} · mejor racha: <span className="num">{c.streak.best}</span> {c.streak.best === 1 ? 'día' : 'días'}</p>
            <TrainingCalendar days={c.days} today={today}
              restWeekdays={new Set(c.routine && c.routine.days.some((d) => d.items.length) ? c.routine.days.filter((d) => !d.items.length).map((d) => d.weekday) : [])} />
          </section>

          {c.routine && c.routine.days.some((d) => d.items.length) && (
            <details className="card">
              <summary style={{ cursor: 'pointer' }}><h2 style={{ display: 'inline' }}>Rutina</h2> <span className="muted">· {c.routine.days.filter((d) => d.items.length).length} días a la semana</span></summary>
              <ul className="list" style={{ gap: '0.45rem', marginTop: '0.8rem' }}>
                {c.routine.days.map((d) => (
                  <li key={d.weekday} style={{ fontSize: '0.93rem' }}>
                    <strong>{d.label}</strong>{' '}
                    {d.items.length ? <span className="muted">· {d.title || 'Entreno'}: {d.items.map((i) => `${i.name} ${i.sets}×${i.reps}`).join(', ')}</span> : <span className="dim">· Descanso</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}

          <section className="stack" style={{ gap: '0.8rem' }}>
            <h2>Últimos entrenamientos</h2>
            <WorkoutDetails details={c.details} openFirst />
          </section>
        </>
      )}
    </div>
  );
}
