import { redirect } from 'next/navigation';
// la antigua sección «Amigos» ahora es «Social»
export default function OldFriends() { redirect('/social'); }
