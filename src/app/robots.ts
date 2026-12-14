import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** Google puede leer la portada y las páginas públicas; lo de dentro de la app es privado. */
export default function robots(): MetadataRoute.Robots {
  return {
    // una sola regla para todos (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot…): lo público se puede leer
    rules: { userAgent: '*', allow: '/', disallow: ['/amigos', '/api/', '/entrenar', '/rutina', '/historial', '/progreso', '/ejercicios', '/cuenta', '/admin', '/social', '/u/', '/perfil', '/bienvenida', '/calendario', '/coach', '/gym', '/resumen', '/recuperar', '/verificar'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
