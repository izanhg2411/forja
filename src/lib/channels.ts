/**
 * Vías de contacto directas. NO van en el código: se configuran en Vercel con
 * CONTACT_EMAIL y CONTACT_PHONE (con prefijo, p. ej. +34600111222). Si falta una, no se enseña.
 */
export function contactChannels() {
  const email = process.env.CONTACT_EMAIL?.trim() || null;
  const raw = process.env.CONTACT_PHONE?.replace(/[^\d+]/g, '') || '';
  const phone = raw.length >= 9 ? (raw.startsWith('+') ? raw : `+34${raw}`) : null;
  return { email, phone };
}
