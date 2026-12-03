import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/db';
import { PostCard } from '@/components/PostCard';
import { PostComments } from '@/components/PostComments';
import { getUser } from '@/lib/auth';
import { HttpError } from '@/lib/data';
import { getPost, listComments } from '@/lib/posts';

export const metadata: Metadata = { title: 'Publicación' };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const me = (await getUser())!;
  const db = await getDb();
  const post = await getPost(db, me, id).catch((e) => { if (e instanceof HttpError) notFound(); throw e; });
  const comments = await listComments(db, me.id, id);
  return (
    <div className="stack" style={{ gap: '1rem', maxWidth: 640 }}>
      <Link href="/social/feed" className="dim" style={{ fontSize: '0.9rem' }}>← Publicaciones</Link>
      <PostCard post={post} meId={me.id} isAdmin={me.isAdmin} detail />
      <PostComments postId={id} ownerId={post.userId} kind={post.kind} bestId={post.bestCommentId} comments={comments} meId={me.id} isAdmin={me.isAdmin} />
    </div>
  );
}
