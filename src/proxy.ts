import { NextResponse, type NextRequest } from 'next/server';

// Comprobación rápida: sin cookie de sesión no se entra a la app.
// La validación real de la sesión se hace en el servidor (getUser) en cada página y API.
const PROTECTED = ['/entrenar', '/rutina', '/historial', '/progreso', '/ejercicios', '/cuenta', '/admin', '/amigos', '/social', '/u', '/perfil', '/bienvenida', '/calendario'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has('forja_session');
  if (!hasSession && PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    const url = request.nextUrl.clone();
    url.pathname = '/entrar';
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/entrenar/:path*', '/rutina/:path*', '/historial/:path*', '/progreso/:path*', '/ejercicios/:path*', '/cuenta/:path*', '/admin/:path*', '/amigos/:path*', '/social/:path*', '/u/:path*', '/perfil/:path*', '/bienvenida', '/calendario'],
};
