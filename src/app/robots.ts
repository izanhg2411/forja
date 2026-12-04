import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** Google puede leer la portada y las páginas públicas; lo de dentro de la app es privado. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/registro', '/entrar', '/contacto', '/privacidad', '/terminos'], disallow: ['/api/', '/entrenar', '/rutina', '/historial', '/progreso', '/ejercicios', '/cuenta', '/admin', '/social', '/u/', '/perfil', '/bienvenida', '/calendario', '/coach', '/gym', '/resumen', '/recuperar', '/verificar'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
