import { after } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { errorResponse, json, sameOrigin } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { createMessage, TOPICS, type Topic } from '@/lib/contact';
import { sendMail } from '@/lib/mail';
import { tooManyAttempts } from '@/lib/rate-limit';
import { SITE_URL } from '@/lib/site';

const schema = z.object({
  name: z.string().trim().min(1, 'Pon tu nombre').max(80),
  email: z.string().trim().email('Pon un correo válido para poder responderte').max(200),
  topic: z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]),
  body: z.string().trim().min(10, 'Cuéntalo con un poco más de detalle').max(3000, 'Máximo 3000 caracteres'),
  web: z.string().optional(), // trampa para bots: un humano no la rellena
});

/** Formulario de contacto: abierto también sin cuenta. Limitado por IP. */
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) return json({ error: 'Origen no permitido' }, 403);
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (tooManyAttempts(`contact:${ip}`, 5, 60 * 60 * 1000)) return json({ error: 'Has enviado varios mensajes seguidos. Espera un rato.' }, 429);
    const data = schema.parse(await req.json());
    if (data.web) return json({ ok: true }); // bot: se ignora sin decírselo
    const user = await getUser();
    await createMessage(await getDb(), { userId: user && !user.isDemo ? user.id : null, name: data.name, email: data.email, topic: data.topic, body: data.body });
    // copia al correo del dueño (CONTACT_EMAIL en Vercel), con «responder» directo a quien escribe
    const owner = process.env.CONTACT_EMAIL;
    if (owner) after(() => sendMail({
      to: owner, replyTo: data.email, subject: `[IronRivals] ${TOPICS[data.topic]}: mensaje de ${data.name}`,
      title: `Nuevo mensaje: ${TOPICS[data.topic]}`,
      paragraphs: [`De: ${data.name} <${data.email}>${user && !user.isDemo ? ' (tiene cuenta)' : ''}`, ...data.body.split(/\n+/)],
      button: { text: 'Ver en el panel de admin', url: `${SITE_URL}/admin` },
      footer: 'Responde a este correo y le llegará directamente a esa persona.',
    }).catch(() => {}));
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
