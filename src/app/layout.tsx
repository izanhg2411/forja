import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';
import { ServiceWorker } from '@/components/ServiceWorker';
import { SITE_URL } from '@/lib/site';
import { OG_IMAGE } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'IronRivals · Tu progreso en el gym: rangos, retos y liga', template: '%s · IronRivals' },
  description: 'App gratis para apuntar tus entrenos del gimnasio: récords automáticos, rango de fuerza por músculo, retos contra tus amigos, liga semanal y tu resumen del año.',
  applicationName: 'IronRivals',
  keywords: ['gym', 'gimnasio', 'registro de entrenamientos', 'app gym', 'rutina', 'rangos de fuerza', 'récords', 'retos', 'liga'],
  // sin canonical global: cada página pública declara el suyo (si no, todas apuntarían a la portada)
  openGraph: { type: 'website', siteName: 'IronRivals', locale: 'es_ES', title: 'IronRivals · Tu progreso en el gym', description: 'Apunta tus entrenos, sube de rango en cada músculo y reta a tus amigos.', images: [OG_IMAGE] },
  twitter: { card: 'summary_large_image', title: 'IronRivals · Tu progreso en el gym', description: 'Apunta tus entrenos, sube de rango en cada músculo y reta a tus amigos.', images: [OG_IMAGE.url] },
  manifest: '/manifest.webmanifest',
  icons: {
    // Google usa el primero que pueda leer: PNG de 48 y 96 px (múltiplos de 48), luego el SVG
    icon: [{ url: '/icon-48.png', sizes: '48x48', type: 'image/png' }, { url: '/icon-96.png', sizes: '96x96', type: 'image/png' }, { url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
  appleWebApp: { capable: true, title: 'IronRivals', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = { themeColor: '#0e0f11', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
