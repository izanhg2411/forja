import { desc, eq, isNull, sql } from 'drizzle-orm';
import type { DB } from '@/db';
import { contactMessages } from '@/db/schema';

export const TOPICS = { duda: 'Duda', problema: 'Problema o error', sugerencia: 'Sugerencia', otro: 'Otro' } as const;
export type Topic = keyof typeof TOPICS;

export async function createMessage(db: DB, input: { userId: string | null; name: string; email: string; topic: Topic; body: string }) {
  await db.insert(contactMessages).values({ ...input, name: input.name.trim(), email: input.email.trim(), body: input.body.trim() });
}

export async function listMessages(db: DB) {
  return db.select().from(contactMessages).orderBy(desc(contactMessages.id)).limit(200);
}

export async function unreadMessages(db: DB) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(contactMessages).where(isNull(contactMessages.readAt));
  return Number(r?.n ?? 0);
}

export async function markMessage(db: DB, id: number, action: 'read' | 'unread' | 'delete') {
  if (action === 'delete') await db.delete(contactMessages).where(eq(contactMessages.id, id));
  else await db.update(contactMessages).set({ readAt: action === 'read' ? new Date() : null }).where(eq(contactMessages.id, id));
}
