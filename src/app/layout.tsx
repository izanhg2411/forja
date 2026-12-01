import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';
import { ServiceWorker } from '@/components/ServiceWorker';

export const metadata: Metadata = {
  title: { default: 'Forja · Registro de entrenamientos', template: '%s · Forja' },
  description: 'Apunta tus series en segundos, detecta récords automáticamente y mira cómo progresas en cada ejercicio.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon-192.png' },
  appleWebApp: { capable: true, title: 'Forja', statusBarStyle: 'black-translucent' },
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
