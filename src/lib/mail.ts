import { SITE_URL } from './site';

/**
 * Envío de correos con Resend (resend.com), sin librerías: una llamada a su API.
 * Necesita RESEND_API_KEY en Vercel. Sin ella la app funciona igual, solo que no manda correos.
 * El remitente sale de MAIL_FROM (por defecto «IronRivals <hola@ironrivals.app>»; el dominio tiene que estar verificado en Resend).
 */
export const mailEnabled = () => Boolean(process.env.RESEND_API_KEY);

type Mail = { to: string; subject: string; title: string; paragraphs: string[]; button?: { text: string; url: string }; footer?: string; replyTo?: string };

/** Para las pruebas: ver qué se habría enviado. */
export const outbox: Mail[] = [];

export async function sendMail(m: Mail) {
  if (process.env.NODE_ENV === 'test' || process.env.MAIL_OUTBOX) { outbox.push(m); if (outbox.length > 50) outbox.shift(); return true; }
  if (!mailEnabled()) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'IronRivals <hola@ironrivals.app>',
        to: [m.to], subject: m.subject, html: html(m), text: text(m),
        ...(m.replyTo ? { reply_to: m.replyTo } : {}),
      }),
    });
    if (!res.ok) console.error('correo', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) {
    console.error('correo', e);
    return false;
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function text(m: Mail) {
  return [m.title, '', ...m.paragraphs, ...(m.button ? ['', `${m.button.text}: ${m.button.url}`] : []), '', m.footer ?? '', '— IronRivals · ' + SITE_URL].join('\n');
}

/** Plantilla sencilla con los colores de la app; funciona en Gmail, Outlook y Apple Mail. */
function html(m: Mail) {
  const p = m.paragraphs.map((t) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#d6d3cc">${esc(t)}</p>`).join('');
  const btn = m.button ? `<p style="margin:22px 0"><a href="${esc(m.button.url)}" style="display:inline-block;background:#ff8a3d;color:#1a0d03;font-weight:700;text-decoration:none;padding:13px 22px;border-radius:999px;font-size:16px">${esc(m.button.text)}</a></p>
<p style="margin:0 0 14px;font-size:13px;color:#8d8a84">Si el botón no funciona, copia este enlace: <br><a href="${esc(m.button.url)}" style="color:#ff8a3d;word-break:break-all">${esc(m.button.url)}</a></p>` : '';
  return `<!doctype html><html lang="es"><body style="margin:0;background:#0e0f11;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0e0f11;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#17181b;border:1px solid #2a2c31;border-radius:16px;padding:28px">
<tr><td>
<p style="margin:0 0 22px;font-size:22px;font-weight:900;letter-spacing:.04em;color:#f3f1ec">IRON<span style="color:#ff8a3d">RIVALS</span></p>
<h1 style="margin:0 0 16px;font-size:22px;color:#f3f1ec">${esc(m.title)}</h1>
${p}${btn}
${m.footer ? `<p style="margin:18px 0 0;font-size:13px;color:#8d8a84">${esc(m.footer)}</p>` : ''}
</td></tr></table>
<p style="margin:16px 0 0;font-size:12px;color:#6d6a65">IronRivals · <a href="${SITE_URL}" style="color:#8d8a84">${SITE_URL.replace('https://', '')}</a></p>
</td></tr></table></body></html>`;
}
