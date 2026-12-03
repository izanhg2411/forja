import Link from 'next/link';

/** Pestañas de Social: publicaciones y personas. */
export function SocialTabs({ active }: { active: 'feed' | 'personas' }) {
  return (
    <nav className="social-tabs" aria-label="Social">
      <Link href="/social/feed" aria-current={active === 'feed' ? 'page' : undefined}>📰 Publicaciones</Link>
      <Link href="/social" aria-current={active === 'personas' ? 'page' : undefined}>👥 Personas</Link>
    </nav>
  );
}
