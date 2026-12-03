import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { Avatar } from '@/components/Avatar';
import { LeagueJoin } from '@/components/LeagueJoin';
import { SocialTabs } from '@/components/SocialTabs';
import { getUser } from '@/lib/auth';
import { todayMadrid } from '@/lib/data';
import { DIVISIONS, RULES, leagueView } from '@/lib/league';

export const metadata: Metadata = { title: 'Liga' };

const Rules = () => (
  <ul className="dim league-rules">
    <li>+{RULES.perDay} por cada día que entrenas</li>
    <li>+{RULES.perPr} por cada récord personal (máx. {RULES.maxPrs} a la semana)</li>
    <li>+{RULES.bonus} extra si entrenas {RULES.bonusDays} días o más</li>
    <li>El domingo a medianoche se cierra: los primeros <b>suben</b> de división y los últimos <b>bajan</b>.</li>
  </ul>
);

export default async function LeaguePage() {
  const me = (await getUser())!;
  const v = await leagueView(await getDb(), me.id, todayMadrid());
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 640 }}>
      <SocialTabs active="liga" />
      {!v ? (
        <section className="card stack league-intro" style={{ gap: '0.8rem', textAlign: 'center' }}>
          <div className="league-divs" aria-hidden="true">{DIVISIONS.map((d) => <span key={d.name} style={{ color: d.color }}>{d.emoji}</span>)}</div>
          <h1>Liga semanal</h1>
          <p className="muted">Compite cada semana con gente de tu nivel. Empiezas en <b style={{ color: DIVISIONS[0].color }}>Bronce</b> y puedes llegar a <b style={{ color: DIVISIONS[4].color }}>Diamante</b>.</p>
          <Rules />
          {me.isDemo ? <p className="dim">Crea una cuenta para entrar en la liga.</p> : <LeagueJoin member={false} />}
          <p className="dim" style={{ fontSize: '0.8rem' }}>Es opcional: tu nombre, foto y puntos los verá la gente de tu división. Puedes salir cuando quieras.</p>
        </section>
      ) : (
        <>
          <div className="league-head card" style={{ borderColor: DIVISIONS[v.division].color }}>
            <span className="league-badge" style={{ color: DIVISIONS[v.division].color }}>{DIVISIONS[v.division].emoji}</span>
            <div>
              <p className="eyebrow">Liga semanal</p>
              <h1 style={{ color: DIVISIONS[v.division].color }}>División {DIVISIONS[v.division].name}</h1>
              <p className="dim" style={{ fontSize: '0.88rem' }}>⏳ Quedan {v.daysLeft} {v.daysLeft === 1 ? 'día' : 'días'} para cerrar la semana</p>
            </div>
          </div>
          {v.last && (
            <p className="card" role="status" style={{ padding: '0.7rem 1rem', borderColor: v.last.move > 0 ? 'var(--good)' : v.last.move < 0 ? 'var(--bad)' : 'var(--line)' }}>
              La semana pasada quedaste <b>{v.last.place}.º</b> con {v.last.points} puntos{v.last.move > 0 ? ` y subiste a ${DIVISIONS[v.division].name} 🎉` : v.last.move < 0 ? ` y bajaste a ${DIVISIONS[v.division].name}. ¡A por ello esta semana!` : '.'}
            </p>
          )}
          <section className="card stack" style={{ gap: '0.3rem' }}>
            <div className="row between"><h2>Clasificación</h2><span className="dim" style={{ fontSize: '0.8rem' }}>si acabara hoy</span></div>
            <ol className="league-table">
              {v.table.map((t) => (
                <li key={t.userId} className={`${t.me ? 'me ' : ''}${t.zone > 0 ? 'up' : t.zone < 0 ? 'down' : ''}`}>
                  <span className="num league-place">{t.place}</span>
                  <Link href={`/u/${t.userId}`} className="row" style={{ gap: '0.5rem', flexWrap: 'nowrap', minWidth: 0 }}>
                    <Avatar id={t.userId} className="avatar-sm" size={34} />
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.me ? 'Tú' : t.name}</span>
                  </Link>
                  <span className="dim league-meta">{t.days}d · {t.prs} PR</span>
                  <b className="num">{t.points}</b>
                  <span aria-label={t.zone > 0 ? 'Sube' : t.zone < 0 ? 'Baja' : 'Se queda'}>{t.zone > 0 ? '▲' : t.zone < 0 ? '▼' : '•'}</span>
                </li>
              ))}
            </ol>
            {v.table.length === 1 && <p className="dim" style={{ fontSize: '0.85rem' }}>De momento estás solo en esta división. ¡Invita a tus amigos a la liga!</p>}
          </section>
          <section className="card stack" style={{ gap: '0.5rem' }}><h2 style={{ fontSize: '1.1rem' }}>Cómo se puntúa</h2><Rules /><LeagueJoin member /></section>
        </>
      )}
    </div>
  );
}
