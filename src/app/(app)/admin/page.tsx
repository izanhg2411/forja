import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db';
import { adminOverview, adminUsers } from '@/lib/admin';
import { AdminReports } from '@/components/AdminReports';
import { AdminMessages } from '@/components/AdminMessages';
import { listMessages } from '@/lib/contact';
import { listReports } from '@/lib/posts';
import { todayMadrid } from '@/lib/data';
import { bigKg, dayMonth, kg } from '@/lib/format';

export const metadata: Metadata = { title: 'Admin' };

const dt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const includeDemo = (await searchParams).demo === '1';
  const db = await getDb();
  const [o, list, reps, msgs] = await Promise.all([adminOverview(db, todayMadrid(), includeDemo), adminUsers(db, includeDemo), listReports(db), listMessages(db)]);
  const max = Math.max(3, ...o.signups.map((d) => d.count));

  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div className="row between">
        <div>
          <p className="eyebrow">Solo tú puedes ver esto</p>
          <h1>Panel de admin</h1>
        </div>
        <Link href={includeDemo ? '/admin' : '/admin?demo=1'} className="btn btn-sm">
          {includeDemo ? 'Ocultar cuentas demo' : `Incluir cuentas demo (${o.demoUsers})`}
        </Link>
      </div>

      <section className="stats" aria-label="Resumen">
        <div className="stat"><div className="value num">{o.users}</div><div className="label">usuarios {includeDemo ? '(con demo)' : 'registrados'}</div></div>
        <div className="stat"><div className="value num">{o.activeLast7}</div><div className="label">han entrenado en 7 días</div></div>
        <div className="stat"><div className="value num">{o.workouts}</div><div className="label">entrenamientos · {o.sets} series</div></div>
        <div className="stat"><div className="value num">{bigKg(o.volume)}</div><div className="label">volumen total levantado</div></div>
      </section>

      <section className="card stack" aria-labelledby="mensajes">
        <h2 id="mensajes">📬 Mensajes <span className="dim num" style={{ fontSize: '1rem' }}>{msgs.filter((m) => !m.readAt).length} sin leer</span></h2>
        <AdminMessages messages={msgs.map((m) => ({ id: m.id, name: m.name, email: m.email, topic: m.topic, body: m.body, createdAt: m.createdAt.toISOString(), read: !!m.readAt }))} />
      </section>

      <section className="card stack" aria-labelledby="reportes">
        <h2 id="reportes">🚩 Reportes <span className="dim num" style={{ fontSize: '1rem' }}>{reps.length}</span></h2>
        <AdminReports reports={reps.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />
      </section>

      <section className="card stack">
        <h2>Registros por día <span className="dim" style={{ fontSize: '0.9rem', textTransform: 'none', fontWeight: 500 }}>· 30 días</span></h2>
        <svg viewBox="0 0 900 150" className="chart" role="img" aria-label={`Registros en 30 días: ${o.signups.reduce((n, d) => n + d.count, 0)}`}>
          {o.signups.map((d, i) => {
            const h = (d.count / max) * 100;
            const { day, month } = dayMonth(d.date);
            return (
              <g key={d.date}>
                <rect x={i * 30 + 6} y={118 - h} width="18" height={Math.max(h, 2)} rx="4" fill={d.count ? '#ff8a3d' : '#2b2f35'}><title>{`${day} ${month}: ${d.count}`}</title></rect>
                {d.count > 0 && <text x={i * 30 + 15} y={111 - h} textAnchor="middle" style={{ fill: '#f1efe9', fontSize: 13, fontWeight: 700 }}>{d.count}</text>}
                {(i % 5 === 0 || i === 29) && <text x={i * 30 + 15} y="142" textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'} style={{ fontSize: 13 }}>{i === 29 ? 'hoy' : `${day} ${month}`}</text>}
              </g>
            );
          })}
        </svg>
      </section>

      <section className="card stack">
        <h2>Usuarios <span className="dim num" style={{ fontSize: '1rem' }}>{list.length}</span></h2>
        {list.length === 0 ? <p className="muted">Todavía no se ha registrado nadie.</p> : (
          <div className="table-scroll">
            <table className="admin-table">
              <thead><tr><th>Usuario</th><th>Registro</th><th>Entrenos</th><th>Series</th><th>Volumen</th><th>Último</th><th>Rutina</th></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <Link href={`/admin/usuarios/${u.id}`} style={{ fontWeight: 650 }}>{u.name}</Link>
                      {u.isAdmin && <span className="badge" style={{ marginLeft: '0.4rem' }}>Admin</span>}
                      {u.isDemo && <span className="tag" style={{ marginLeft: '0.4rem' }}>Demo</span>}
                      <span className="dim" style={{ display: 'block', fontSize: '0.82rem' }}>{u.email}</span>
                    </td>
                    <td className="muted" style={{ whiteSpace: 'nowrap' }}>{dt.format(u.createdAt)}</td>
                    <td className="num">{u.workouts}</td>
                    <td className="num">{u.sets}</td>
                    <td className="num" style={{ whiteSpace: 'nowrap' }}>{kg(u.volume)} kg</td>
                    <td className="muted" style={{ whiteSpace: 'nowrap' }}>{u.lastWorkout ? (() => { const d = dayMonth(u.lastWorkout); return `${d.day} ${d.month}`; })() : '—'}</td>
                    <td className="muted">{u.routineExercises ? `${u.routineExercises} ej.` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="dim" style={{ fontSize: '0.85rem' }}>Las contraseñas no se ven: están cifradas y nadie puede leerlas.</p>
    </div>
  );
}
