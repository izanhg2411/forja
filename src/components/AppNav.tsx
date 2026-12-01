'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { IconChart, IconHistory, IconList, IconLogout, IconTrain, Logo } from './icons';

const LINKS = [
  { href: '/entrenar', label: 'Entrenar', Icon: IconTrain },
  { href: '/historial', label: 'Historial', Icon: IconHistory },
  { href: '/progreso', label: 'Progreso', Icon: IconChart },
  { href: '/ejercicios', label: 'Ejercicios', Icon: IconList },
];

export function AppNav({ name, isDemo }: { name: string; isDemo: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => path === href || path.startsWith(href + '/');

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
          <Link href="/entrenar" className="logo"><Logo className="logo-mark" />Forja</Link>
          <nav className="nav desktop" aria-label="Principal">
            {LINKS.map(({ href, label, Icon }) => (
              <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}><Icon />{label}</Link>
            ))}
          </nav>
          <div className="row" style={{ gap: '0.4rem' }}>
            <span className="muted" style={{ fontSize: '0.9rem' }}>{name}</span>
            <button className="btn btn-ghost btn-icon" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><IconLogout /></button>
          </div>
        </div>
      </header>
      <nav className="tabbar" aria-label="Principal">
        {LINKS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}><Icon />{label}</Link>
        ))}
      </nav>
    </>
  );
}
