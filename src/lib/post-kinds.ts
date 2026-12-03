/** Tipos de publicación (compartido entre servidor y cliente). */
export const KINDS = {
  entreno: { label: 'Entreno hecho', emoji: '💪' },
  progreso: { label: 'Progreso', emoji: '📸' },
  puntuame: { label: 'Puntúame', emoji: '⭐' },
  tecnica: { label: 'Técnica', emoji: '🎥' },
  corrigeme: { label: 'Corrígeme', emoji: '🛠️' },
} as const;
