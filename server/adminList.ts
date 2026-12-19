export const ADMIN_EMAILS: string[] = [
  'shivakshchaudhary2009@gmail.com',
  'shivakshchaudhary2010@gmail.com',
  'admin@arenax.gg',
  (process.env.ADMIN_EMAIL || '').toLowerCase().trim(),
  ...(process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',').map(e => e.trim().toLowerCase()) : [])
].filter(Boolean);

export function isUserAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
}
