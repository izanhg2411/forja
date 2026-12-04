import { Avatar } from './Avatar';
import Link from 'next/link';

export function PeopleList({ people, empty }: { people: { id: string; name: string; username?: string | null; state?: string }[]; empty: string }) {
  if (!people.length) return <div className="card empty"><p>{empty}</p></div>;
  return (
    <ul className="list">
      {people.map((p) => (
        <li key={p.id}>
          <Link href={`/u/${p.id}`} className="card friend-item">
            <Avatar id={p.id} />
            <span><strong>{p.name}</strong>{p.username && <span className="handle"> @{p.username}</span>}</span>
            <span className="dim" style={{ fontSize: '0.85rem' }}>{p.state === 'following' ? 'Le sigues' : p.state === 'pending' ? 'Solicitud enviada' : ''}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
