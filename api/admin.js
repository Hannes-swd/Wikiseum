// Admin-Schnittstelle
//   GET  /api/admin?a=me                       -> { admin }
//   GET  /api/admin?a=list                     -> Admins + Tagesstrecken (nur Admins)
//   POST /api/admin?a=add     {email}
//   POST /api/admin?a=remove  {email}
//   POST /api/admin?a=route   {lang, start, target}  -> Titel aus der Wikipedia "lang", gespeichert auf Englisch
//   POST /api/admin?a=random  {lang}             -> neue Zufallsstrecke als Rätsel von heute
//   POST /api/admin?a=reset                      -> wieder automatische Strecke
import { userFromToken } from '../lib/auth.js';
import { isAdmin, adminList, addAdmin, removeAdmin, cleanEmail, validEmail, emailsOf } from '../lib/admin.js';
import { currentRoute, setRoute, resetRoute } from '../lib/route.js';
import { generateRoute } from '../lib/routegen.js';
import { today } from '../lib/daily.js';
import { randomUUID } from 'node:crypto';
import { canonical, translate } from '../lib/wikicheck.js';

const LANGS = ['de', 'en', 'fr', 'es', 'it', 'nl'];

// Strecke für die Anzeige: in der Sprache des Admins und auf Englisch
async function routeView(lang) {
  const r = await currentRoute(lang);
  let auto = r.auto;
  if (r.lang !== 'en') {
    try { const m = await translate('en', r.lang, [r.auto.start, r.auto.target]); auto = { start: m.get(r.auto.start) || r.auto.start, target: m.get(r.auto.target) || r.auto.target }; } catch { /* englisch lassen */ }
  }
  return { lang: r.lang, start: r.start, target: r.target, en: r.en, custom: r.custom, auto, date: r.date };
}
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
      const me = await emailsOf(uid);
      const lang = LANGS.includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'en';
      return send(res, 200, { admins: (await adminList()).map((x) => ({ ...x, me: me.includes(x.email) })), route: await routeView(lang) });
    }

    if (req.method !== 'POST') return send(res, 405, { code: 'server', error: 'Nicht erlaubt' });
    const body = await readBody(req);

    if (a === 'guessAnswer') {
      if (!LANGS.includes(body.lang)) return send(res, 400, {code:'server'});
      const { dailyPuzzle } = await import('../lib/guess-daily.js');
      const puzzle = await dailyPuzzle(body.lang);
      return send(res, 200, {answer: puzzle.answers[0]});
    }

    if (a === 'guessSet' || a === 'guessRandom') {
      if (!LANGS.includes(body.lang)) return send(res, 400, {code:'server'});
      const title = a === 'guessSet' ? String(body.title || '').trim() : '';
      if (a === 'guessSet' && (!title || title.length > 200 || /[:|#]/.test(title))) {
        return send(res, 400, {code:'pickSuggestion'});
      }
      const { changeDailyPuzzle } = await import('../lib/guess-daily.js');
      try {
        await changeDailyPuzzle(body.lang, title);
        return send(res, 200, {ok:true});
      } catch {
        return send(res, 422, {error:'Dieser Artikel ist nicht als Rätsel verfügbar. Bitte erneut versuchen oder einen anderen wählen.'});
      }
    }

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

    // Neues Tagesrätsel auswürfeln (gleicher Generator wie beim Wettlauf)
    if (a === 'random') {
      const lang = LANGS.includes(body.lang) ? body.lang : 'en';
      for (let i = 0; i < 3; i++) {
        const r = await generateRoute(`admin|${randomUUID()}`, today()).catch(() => null);
        if (!r) continue;
        await setRoute(r.start, r.target);
        return send(res, 200, { ok: true, route: await routeView(lang) });
      }
      return send(res, 503, { code: 'noRoute', error: 'Keine Strecke gefunden' });
    }

    if (a === 'route' || a === 'reset') {
      const lang = LANGS.includes(body.lang) ? body.lang : 'en';
      if (a === 'reset') { await resetRoute(); return send(res, 200, { ok: true, route: await routeView(lang) }); }
      const s = String(body.start || '').trim().slice(0, 200), t = String(body.target || '').trim().slice(0, 200);
      // 1. Gibt es die Seiten in der Sprache des Admins wirklich?
      const c = await canonical(lang, [s, t]);
      const start = c.get(s), target = c.get(t);
      if (!start || !target) return send(res, 400, { code: 'unknown', title: !start ? s : t, error: 'Unbekannter Artikel' });
      if (start === target) return send(res, 400, { code: 'same', error: 'Start und Ziel sind gleich.' });
      // 2. Auf Englisch umrechnen: die Strecke gilt für alle Sprachen
      const en = await translate(lang, 'en', [start, target]);
      const enStart = en.get(start), enTarget = en.get(target);
      if (!enStart || !enTarget) return send(res, 400, { code: 'noEnglish', title: !enStart ? start : target, error: 'Keine englische Seite' });
      const ce = await canonical('en', [enStart, enTarget]);
      await setRoute(ce.get(enStart) || enStart, ce.get(enTarget) || enTarget);
      return send(res, 200, { ok: true, route: await routeView(lang) });
    }

    send(res, 404, { code: 'server', error: 'Unbekannte Aktion' });
  } catch (e) {
    console.error(e);
    send(res, 500, { code: 'server', error: 'Serverfehler' });
  }
}
