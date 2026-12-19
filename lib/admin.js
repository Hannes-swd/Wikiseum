// Admins: feste Admins aus der Umgebungsvariable ADMIN_EMAILS (kommagetrennt),
// weitere werden von Admins auf der Admin-Seite hinzugefügt und in Redis gespeichert.
import { createClerkClient } from '@clerk/backend';
import { getJson, setJson } from './store.js';

const KEY = 'wikiseum:admins';
const fixed = () => (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
export const cleanEmail = (e) => String(e || '').trim().toLowerCase().slice(0, 200);
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// E-Mail-Adressen eines Clerk-Nutzers (kurz zwischengespeichert)
const emailCache = new Map();
export async function emailsOf(uid) {
  const hit = emailCache.get(uid);
  if (hit && hit.exp > Date.now()) return hit.emails;
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || !uid) return [];
  try {
    const u = await createClerkClient({ secretKey }).users.getUser(uid);
    const emails = (u.emailAddresses || [])
      .filter((e) => e.verification?.status === 'verified')
      .map((e) => e.emailAddress.toLowerCase());
    emailCache.set(uid, { emails, exp: Date.now() + 5 * 60 * 1000 });
    return emails;
  } catch { return []; }
}

export async function adminList() {
  const extra = (await getJson(KEY)) || [];
  const f = fixed();
  return [...f.map((email) => ({ email, fixed: true })), ...extra.filter((e) => !f.includes(e)).map((email) => ({ email, fixed: false }))];
}
export async function isAdmin(uid) {
  if (!uid) return false;
  const emails = await emailsOf(uid);
  if (!emails.length) return false;
  const all = (await adminList()).map((a) => a.email);
  return emails.some((e) => all.includes(e));
}
export async function addAdmin(email) {
  const list = (await getJson(KEY)) || [];
  if (!list.includes(email)) list.push(email);
  await setJson(KEY, list);
}
export async function removeAdmin(email) {
  const list = ((await getJson(KEY)) || []).filter((e) => e !== email);
  await setJson(KEY, list);
}
