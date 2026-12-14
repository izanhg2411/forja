import Link from 'next/link';
import { Brand, Logo } from './icons';

/** Cabecera y pie de las páginas públicas: enlaces internos para usuarios y buscadores. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <header className="container row between" style={{ minHeight: 72 }}>
        <Link href="/" className="logo" aria-label="IronRivals, inicio"><Logo className="logo-mark" /><Brand /></Link>
        <nav className="row" style={{ gap: '0.5rem' }} aria-label="Principal">
          <Link href="/entrar" className="btn btn-ghost btn-sm">Entrar</Link>
          <Link href="/registro" className="btn btn-sm">Crear cuenta</Link>
        </nav>
      </header>
      <main className="container" style={{ padding: '1.5rem 0 3rem' }}>{children}</main>
      <PublicFooter />
    </div>
  );
}

export function PublicFooter() {
  return (
    <footer className="container dim" style={{ padding: '2.5rem 0', fontSize: '0.88rem', display: 'grid', gap: '0.5rem' }}>
      <nav aria-label="Sobre IronRivals" className="row" style={{ gap: '0.4rem 1rem', flexWrap: 'wrap' }}>
        <Link href="/funciones">Funciones</Link>
        <Link href="/retos-con-amigos">Retos con amigos</Link>
        <Link href="/rangos-de-fuerza">Rangos de fuerza</Link>
        <Link href="/contacto">Contacto</Link>
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/terminos">Condiciones</Link>
        <Link href="/eliminar-cuenta">Eliminar cuenta</Link>
      </nav>
      <p>© IronRivals, una app de RiftPlay</p>
    </footer>
  );
}
