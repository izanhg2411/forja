import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// fecha de la última revisión del contenido público (cámbiala al editar esas páginas)
const UPDATED = '2026-12-14';

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number) => ({ url: `${SITE_URL}${path}`, changeFrequency: 'monthly' as const, priority, lastModified: UPDATED });
  return [page('', 1), page('/funciones', 0.9), page('/retos-con-amigos', 0.8), page('/rangos-de-fuerza', 0.8), page('/registro', 0.7), page('/entrar', 0.5), page('/contacto', 0.3), page('/privacidad', 0.2), page('/terminos', 0.2), page('/eliminar-cuenta', 0.2)];
}
