import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { redirect } from 'next/navigation';
import { ProfileForm } from '@/components/ProfileForm';
import { Brand, Logo } from '@/components/icons';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = pageMeta({ path: '/bienvenida', title: 'Bienvenida', description: 'Primeros pasos en IronRivals.', index: false });

export default async function Welcome() {
  const me = await getUser();
  if (!me) redirect('/entrar');
  if (me.onboardedAt || me.isDemo) redirect('/entrenar');
  return (
    <main className="container" style={{ maxWidth: 620, padding: '2.5rem 0 4rem' }}>
      <span className="logo" style={{ marginBottom: '1.5rem' }}><Logo className="logo-mark" /><Brand /></span>
      <p className="eyebrow">Un último paso, {me.name.split(' ')[0]}</p>
      <h1 style={{ marginBottom: '0.6rem' }}>Tu perfil</h1>
      <p className="muted" style={{ marginBottom: '1.4rem' }}>
        Con tu género, edad, altura y peso dibujamos tu cuerpo y calculamos el rango de cada músculo según tus marcas.
        Podrás cambiarlos cuando quieras, y apuntar tu peso a medida que cambie.
      </p>
      <ProfileForm mode="bienvenida" initial={{ name: me.name, gender: null, birthDate: null, heightCm: null, weightKg: null, isPrivate: false, showBodyStats: false }} />
    </main>
  );
}
