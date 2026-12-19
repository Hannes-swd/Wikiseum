// Admin-Schnittstelle
//   GET  /api/admin?a=me                       -> { admin }
//   GET  /api/admin?a=list                     -> Admins + Tagesstrecken (nur Admins)
//   POST /api/admin?a=add     {email}
//   POST /api/admin?a=remove  {email}
//   POST /api/admin?a=route   {lang, start, target}
//   POST /api/admin?a=reset   {lang}             -> wieder automatische Strecke
import { userFromToken } from '../lib/auth.js';
import { isAdmin, adminList, addAdmin, removeAdmin, cleanEmail, validEmail, emailsOf } from '../lib/admin.js';
import { currentRoute, setRoute, resetRoute } from '../lib/route.js';
import { DAILY_LANGS } from '../lib/daily.js';
import { canonical } from '../lib/wikicheck.js';
import { send, readBody, bearer } from '../lib/http.js';

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const a = url.searchParams.get('a');
    const uid = await userFromToken(bearer(req));
    if (!uid) return send(res, 401, { code: 'login', error: 'Bitte zuerst anmelden.' });
    const admin = await isAdmin(uid);
    if (req.method === 'GET' && a === 'me') return send(res, 200, { admin });
    if (!admin) return send(res, 403, { code: 'forbidden', error: 'Nur für Admins.' });

    if (req.method === 'GET' && a === 'list') {
      const routes = {};
      for (const lang of DAILY_LANGS) {
        const r = await currentRoute(lang);
        routes[lang] = { start: r.start, target: r.target, custom: r.custom, auto: r.auto, date: r.date };
      }
      const me = await emailsOf(uid);
      return send(res, 200, { admins: (await adminList()).map((x) => ({ ...x, me: me.includes(x.email) })), routes });
    }

    if (req.method !== 'POST') return send(res, 405, { code: 'server', error: 'Nicht erlaubt' });
    const body = await readBody(req);

    if (a === 'add' || a === 'remove') {
      const email = cleanEmail(body.email);
      if (!validEmail(email)) return send(res, 400, { code: 'email', error: 'Ungültige E-Mail-Adresse.' });
      const list = await adminList();
      if (a === 'remove') {
        if (list.find((x) => x.email === email)?.fixed) return send(res, 400, { code: 'fixed', error: 'Feste Admins können nicht entfernt werden.' });
        await removeAdmin(email);
      } else await addAdmin(email);
      return send(res, 200, { ok: true, admins: await adminList() });
    }

    if (a === 'route' || a === 'reset') {
      const lang = DAILY_LANGS.includes(body.lang) ? body.lang : null;
      if (!lang) return send(res, 400, { code: 'server', error: 'Unbekannte Sprache' });
      if (a === 'reset') { await resetRoute(lang); return send(res, 200, { ok: true, route: await currentRoute(lang) }); }
      const s = String(body.start || '').trim().slice(0, 200), t = String(body.target || '').trim().slice(0, 200);
      const c = await canonical(lang, [s, t]);
      const start = c.get(s), target = c.get(t);
      if (!start || !target) return send(res, 400, { code: 'unknown', title: !start ? s : t, error: 'Unbekannter Artikel' });
      if (start === target) return send(res, 400, { code: 'same', error: 'Start und Ziel sind gleich.' });
      await setRoute(lang, start, target);
      return send(res, 200, { ok: true, route: await currentRoute(lang) });
    }

    send(res, 404, { code: 'server', error: 'Unbekannte Aktion' });
  } catch (e) {
    console.error(e);
    send(res, 500, { code: 'server', error: 'Serverfehler' });
  }
}
