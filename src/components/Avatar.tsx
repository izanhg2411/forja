/** Foto de perfil (o la inicial, si no tiene) servida por /api/avatar/[id]. */
export function Avatar({ id, className = 'avatar-sm', size, style }: { id: string; className?: string; size?: number; style?: React.CSSProperties }) {
  return <img src={`/api/avatar/${id}`} alt="" className={`${className} avatar-img`} width={size} height={size} style={style} loading="lazy" aria-hidden="true" />;
}
