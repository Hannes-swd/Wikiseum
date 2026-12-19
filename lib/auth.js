// Prüft das Sitzungs-Token von Clerk (aus dem Browser) und gibt die Nutzer-ID zurück.
import { verifyToken } from '@clerk/backend';

export async function userFromToken(token) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || !token || typeof token !== 'string') return null;
  try {
    const p = await verifyToken(token, { secretKey });
    return p?.sub || null;
  } catch { return null; }
}
