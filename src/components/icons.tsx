// Iconos SVG propios (trazo 2px), sin dependencias.
type P = { className?: string };
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const Logo = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect x="1" y="1" width="30" height="30" rx="8" fill="#ff8a3d" />
    {/* mancuerna partida por un rayo: fuerza y rivalidad */}
    <g fill="#1a0d03">
      <rect x="4" y="12" width="3" height="8" rx="1" /><rect x="7.2" y="9" width="3.6" height="14" rx="1.3" />
      <rect x="21.2" y="9" width="3.6" height="14" rx="1.3" /><rect x="25" y="12" width="3" height="8" rx="1" />
      <path d="M17.6 7.5 12.4 16.6h3.6l-1.6 7.9 5.2-9.1H16Z" />
    </g>
  </svg>
);

/** Nombre de la app con «Rise» en el color de acento. */
export const Brand = () => <span>Iron<span style={{ color: 'var(--accent)' }}>Rivals</span></span>;
export const IconTrain = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11" /></svg>);
export const IconHistory = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><rect x="3" y="4.5" width="18" height="16" rx="3" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></svg>);
export const IconChart = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M3 20h18M5 16l4.5-5 4 3L20 6" /></svg>);
export const IconList = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>);
export const IconPlus = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>);
export const IconTrash = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>);
export const IconCopy = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></svg>);
export const IconTrophy = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M9.5 17h5" /></svg>);
export const IconTimer = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M10 2h4" /></svg>);
export const IconBell = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 21h4" /></svg>);
export const IconLogout = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" /></svg>);
export const IconRoutine = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><rect x="3" y="4.5" width="18" height="16" rx="3" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7.5 14l2 2 4-4" /></svg>);
export const IconShield = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>);
export const IconUp = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="m6 15 6-6 6 6" /></svg>);
export const IconDown = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="m6 9 6 6 6-6" /></svg>);
export const IconFriends = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></svg>);
export const IconArrow = (p: P) => (<svg viewBox="0 0 24 24" {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
