// Registro del service worker como <script> en el HTML: así funciona en todas las páginas
// (también la portada) antes de que cargue React, y herramientas como PWABuilder lo detectan.
const REGISTER = "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}";

export function ServiceWorker() {
  if (process.env.NODE_ENV !== 'production') return null;
  return <script dangerouslySetInnerHTML={{ __html: REGISTER }} />;
}
