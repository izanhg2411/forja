import type { Metadata } from 'next';
import { SITE_URL } from './site';

/** Descripción de la marca: la misma en la portada, los datos estructurados y llms.txt. */
export const BRAND_DESCRIPTION = 'IronRivals es una app web gratuita en español para apuntar tus entrenamientos de gimnasio, ver tu rango de fuerza en cada músculo y competir con tus amigos con retos 1 contra 1, una liga semanal y el ranking de tu gimnasio.';

export const OG_IMAGE = { url: '/og.png', width: 1200, height: 630, alt: 'IronRivals: apunta tus entrenos, sube de rango y reta a tus amigos' };

/** Metadatos de una página pública: título, descripción y canonical propios (no heredados de la portada). */
export function pageMeta({ path, title, description, index = true }: { path: string; title: string; description: string; index?: boolean }): Metadata {
  const url = path || '/';
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'IronRivals', locale: 'es_ES', url, title, description, images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

export const absolute = (path: string) => `${SITE_URL}${path}`;

/** Identidad de la marca para buscadores: organización, web y aplicación (ids estables para enlazarlas entre sí). */
export function brandGraph() {
  const org = absolute('/#organization');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': org, name: 'IronRivals', url: absolute('/'), logo: absolute('/icon-512.png'), description: BRAND_DESCRIPTION, parentOrganization: { '@type': 'Organization', name: 'RiftPlay' } },
      { '@type': 'WebSite', '@id': absolute('/#website'), name: 'IronRivals', url: absolute('/'), inLanguage: 'es', publisher: { '@id': org } },
      {
        '@type': 'WebApplication', '@id': absolute('/#app'), name: 'IronRivals', url: absolute('/'), description: BRAND_DESCRIPTION,
        applicationCategory: 'HealthApplication', applicationSubCategory: 'Fitness', operatingSystem: 'Web', browserRequirements: 'Requiere un navegador moderno con JavaScript',
        inLanguage: 'es', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@id': org },
        featureList: ['Registro de entrenamientos de gimnasio', 'Récords y 1RM estimado automáticos', 'Rango de fuerza por músculo', 'Retos 1 contra 1 entre amigos', 'Liga semanal con divisiones', 'Ranking de tu gimnasio', 'Racha que respeta los días de descanso', 'Resumen mensual y anual'],
        screenshot: absolute('/screenshots/entrenar.webp'),
      },
    ],
  };
}
