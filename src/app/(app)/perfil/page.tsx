import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';

export default async function MyProfile() {
  redirect(`/u/${(await getUser())!.id}`);
}
