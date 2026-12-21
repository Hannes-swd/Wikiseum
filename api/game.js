// Tages-Speedrun: Strecke, Start, Ziel prüfen und Bestenliste.
//   GET  /api/game?a=daily&lang=de           -> Strecke + Bestenliste
//   POST /api/game?a=start  {lang}            -> Lauf beginnt (Uhr läuft auf dem Server)
//   POST /api/game?a=finish {runId, steps, name} -> Weg prüfen, Zeit eintragen
import { randomUUID } from 'crypto';
import { today } from '../lib/daily.js';
import { currentRoute, routeIn } from '../lib/route.js';
import { generateRoute } from '../lib/routegen.js';
import { isAdmin } from '../lib/admin.js';
import { send, readBody, bearer } from '../lib/http.js';
import { checkPath } from '../lib/wikicheck.js';
import { userFromToken } from '../lib/auth.js';
import { getJson, setJson, del, hget, hset, hgetall, persistent } from '../lib/store.js';

const BOARD_TTL = 9 * 24 * 3600;
const RUN_TTL = 6 * 3600;
// Eine Bestenliste pro Tag, Sprache und Strecke (ändert ein Admin die Strecke, beginnt eine neue Liste)
// Eine Bestenliste für alle Sprachen, pro Tag und Strecke (englische Titel)
const boardKey = (r) => `wikiseum:board:${r.date}:${r.en.start}>${r.en.target}`;

const cleanName = (n) => String(n || '').trim().slice(0, 24) || 'Besucher';

async function board(route) {
  const all = await hgetall(boardKey(route));
  return Object.values(all)
    .sort((a, b) => a.ms - b.ms || a.portals - b.portals)
    .slice(0, 100)
    .map(({ name, ms, portals, admin, lang }) => ({ name, ms, portals, admin: !!admin, lang }));
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const a = url.searchParams.get('a');

    if (req.method === 'GET' && a === 'daily') {
      const route = await currentRoute(url.searchParams.get('lang') || 'de');
      const token = bearer(req);
      const g = String(req.headers['x-guest'] || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
      const uid = (token ? await userFromToken(token).catch(() => null) : null) || (g.length >= 16 ? 'guest:' + g : null);
      const mine = uid ? await hget(boardKey(route), uid) : null;
      const { lang, date, start, target, en, custom } = route;
      return send(res, 200, { lang, date, start, target, en, custom, board: await board(route), mine: mine && { ms: mine.ms, portals: mine.portals }, persistent });
    }

    // Zufällige Strecke für den Wettlauf (gleicher Generator wie beim Tages-Speedrun)
    if (req.method === 'GET' && a === 'random') {
      const lang = url.searchParams.get('lang') || 'en';
      for (let i = 0; i < 3; i++) {
        const r = await generateRoute(`race|${randomUUID()}`, today()).catch(() => null);
        if (!r) continue;
        const t = await routeIn(lang, r.start, r.target);
        if (t) return send(res, 200, { lang, ...t, en: { start: r.start, target: r.target } });
      }
      return send(res, 503, { code: 'server', error: 'Keine Strecke gefunden' });
    }

    if (req.method !== 'POST') return send(res, 405, { code: 'server', error: 'Nicht erlaubt' });
    // Konto freiwillig: ohne Anmeldung zählt eine zufällige Gast-ID aus dem Browser
    const tok = bearer(req);
    const guest = String(req.headers['x-guest'] || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
    const uid = (tok ? await userFromToken(tok).catch(() => null) : null) || (guest.length >= 16 ? 'guest:' + guest : null);
    if (!uid) return send(res, 400, { code: 'server', error: 'Gast-ID fehlt' });
    const body = await readBody(req);

    if (a === 'start') {
      const { lang, date, start, target, en } = await currentRoute(body.lang || 'de');
      const runId = randomUUID();
      await setJson(`wikiseum:run:${runId}`, { uid, t0: Date.now(), lang, date, start, target, en }, RUN_TTL);
      return send(res, 200, { runId, lang, date, start, target });
    }

    if (a === 'finish') {
      const key = `wikiseum:run:${String(body.runId || '').slice(0, 64)}`;
      const run = await getJson(key);
      if (!run || run.uid !== uid) return send(res, 400, { code: 'run', error: 'Lauf nicht gefunden.' });
      const ms = Date.now() - run.t0;
      await del(key);
      const steps = Array.isArray(body.steps) ? body.steps : [];
      const check = await checkPath(run.lang, run.start, run.target, steps);
      if (!check.ok) return send(res, 400, { code: 'path', reason: check.reason, error: 'Lauf nicht gewertet' });
      const portals = steps.length;
      const bk = boardKey(run);
      const prev = await hget(bk, uid);
      const better = !prev || ms < prev.ms || (ms === prev.ms && portals < prev.portals);
      const name = cleanName(body.name);
      const admin = uid.startsWith('guest:') ? false : await isAdmin(uid);
      if (better) await hset(bk, uid, { name, ms, portals, admin, lang: run.lang, at: Date.now() }, BOARD_TTL);
      else if (prev.name !== name || !!prev.admin !== admin) await hset(bk, uid, { ...prev, name, admin }, BOARD_TTL);
      const list = await board(run);
      const best = better ? { ms, portals } : { ms: prev.ms, portals: prev.portals };
      const rank = list.findIndex((e) => e.ms === best.ms && e.portals === best.portals && e.name === name) + 1;
      return send(res, 200, { ms, portals, better, best, rank, board: list, date: run.date, today: today() });
    }

    send(res, 404, { code: 'server', error: 'Unbekannte Aktion' });
  } catch (e) {
    console.error(e);
    send(res, 500, { code: 'server', error: 'Serverfehler' });
  }
}
