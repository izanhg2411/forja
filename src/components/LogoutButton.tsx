'use client';
import { useRouter } from 'next/navigation';

export function LogoutButton() {
  const router = useRouter();
  return (
    <button className="btn btn-sm" style={{ width: 'fit-content' }} onClick={async () => { await fetch('/api/auth/salir', { method: 'POST' }); router.push('/'); router.refresh(); }}>
      Cerrar sesión
    </button>
  );
}
