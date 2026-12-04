'use client';
import { Avatar } from './Avatar';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { IconBell, IconChart, IconFriends, IconHistory, IconList, IconLogout, IconRoutine, IconShield, IconTrain, Brand, Logo } from './icons';

const LINKS = [
  { href: '/entrenar', label: 'Entrenar', Icon: IconTrain },
  { href: '/rutina', label: 'Rutina', Icon: IconRoutine },
  { href: '/historial', label: 'Historial', Icon: IconHistory },
  { href: '/progreso', label: 'Progreso', Icon: IconChart },
  { href: '/coach', label: 'Coach', Icon: IconChart },
  { href: '/social/feed', label: 'Social', Icon: IconFriends },
  { href: '/ejercicios', label: 'Ejercicios', Icon: IconList },
];
// en el móvil caben 5 pestañas: Ejercicios se abre desde Rutina y desde Mi cuenta
const MOBILE = LINKS.filter((l) => l.href !== '/ejercicios' && l.href !== '/coach');

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function AppNav({ userId, name, isDemo, isAdmin, pending = 0, today, adminUnread = 0 }: { userId: string; name: string; isDemo: boolean; isAdmin: boolean; pending?: number; today: string; adminUnread?: number }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => href === '/social/feed' ? path.startsWith('/social') : path === href || path.startsWith(href + '/');

  async function logout() {
    await fetch('/api/auth/salir', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  return (
    <>
      {isDemo && <div className="demo-banner">Estás en una cuenta de demostración: los datos se borran en 24 horas.</div>}
      <header className="app-header">
        <div className="container">
          <Link href="/entrenar" className="logo"><Logo className="logo-mark" /><Brand /></Link>
          <nav className="nav desktop" aria-label="Principal">
            {LINKS.map(({ href, label, Icon }) => (
              <Link key={href} href={href} title={label} aria-current={active(href) ? 'page' : undefined} style={{ position: 'relative' }}><Icon /><span className="nav-label">{label}</span>
                {href === '/social/feed' && pending > 0 && <span className="nav-badge" aria-label={`${pending} solicitudes`}>{pending}</span>}</Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link href="/calendario" className="mini-cal" aria-label={`Calendario: hoy es ${Number(today.slice(8))} de ${MONTHS[Number(today.slice(5, 7)) - 1]}`} title="Calendario" aria-current={active('/calendario') ? 'page' : undefined}>
              <span className="mo">{MONTHS[Number(today.slice(5, 7)) - 1]}</span><span className="dd">{Number(today.slice(8))}</span>
            </Link>
            {isAdmin && <Link href="/admin" className="btn btn-sm btn-ghost admin-btn" aria-label="Admin" aria-current={active('/admin') ? 'page' : undefined}><IconShield /><span className="hide-md">Admin</span>{adminUnread > 0 && <span className="nav-badge" aria-label={`${adminUnread} mensajes sin leer`}>{adminUnread}</span>}</Link>}
            <Link href="/cuenta#avisos" className="btn btn-ghost btn-icon" aria-label="Avisos y mi cuenta" title="Avisos y mi cuenta" aria-current={active('/cuenta') ? 'page' : undefined}><IconBell /></Link>
            <Link href="/perfil" className="muted user-link" title="Mi perfil" aria-label={`Mi perfil (${name})`}><span className="hide-md">{name}</span><Avatar id={userId} className="avatar-sm" size={36} /></Link>
            <button className="btn btn-ghost btn-icon hide-sm" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><IconLogout /></button>
          </div>
        </div>
      </header>
      <nav className="tabbar" aria-label="Principal">
        {MOBILE.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} style={{ position: 'relative' }}><Icon />{label}
            {href === '/social/feed' && pending > 0 && <span className="nav-badge" style={{ position: 'absolute', top: 2, right: '22%' }} aria-label={`${pending} solicitudes`}>{pending}</span>}</Link>
        ))}
      </nav>
    </>
  );
}
