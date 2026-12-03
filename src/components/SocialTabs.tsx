import Link from 'next/link';

/** Pestañas de Social: publicaciones, personas, retos y liga. */
export function SocialTabs({ active }: { active: 'feed' | 'personas' | 'retos' | 'liga' }) {
  const tab = (key: typeof active, href: string, label: string) => <Link href={href} aria-current={active === key ? 'page' : undefined}>{label}</Link>;
  return (
    <nav className="social-tabs" aria-label="Social">
      {tab('feed', '/social/feed', '📰 Feed')}
      {tab('personas', '/social', '👥 Personas')}
      {tab('retos', '/social/retos', '🏁 Retos')}
      {tab('liga', '/social/liga', '🏆 Liga')}
    </nav>
  );
}
