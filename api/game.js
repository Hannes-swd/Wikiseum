// Tages-Speedrun: Strecke, Start, Ziel prüfen und Bestenliste.
//   GET  /api/game?a=daily&lang=de           -> Strecke + Bestenliste
//   POST /api/game?a=start  {lang}            -> Lauf beginnt (Uhr läuft auf dem Server)
//   POST /api/game?a=finish {runId, steps, name} -> Weg prüfen, Zeit eintragen
import { randomUUID } from 'crypto';
import { dailyRoute, today } from '../lib/daily.js';
import { checkPath } from '../lib/wikicheck.js';
import { userFromToken } from '../lib/auth.js';
import { getJson, setJson, del, hget, hset, hgetall, persistent } from '../lib/store.js';

const BOARD_TTL = 9 * 24 * 3600;
const RUN_TTL = 6 * 3600;
const boardKey = (lang, date) => `wikiseum:board:${lang}:${date}`;

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) break; }
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}
const cleanName = (n) => String(n || '').trim().slice(0, 24) || 'Besucher';

async function board(lang, date) {
  const all = await hgetall(boardKey(lang, date));
  return Object.values(all)
    .sort((a, b) => a.ms - b.ms || a.portals - b.portals)
    .slice(0, 100)
    .map(({ name, ms, portals }) => ({ name, ms, portals }));
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const a = url.searchParams.get('a');

    if (req.method === 'GET' && a === 'daily') {
      const route = dailyRoute(url.searchParams.get('lang') || 'de');
      const token = (req.headers.authorization || '').replace(/^Bearer /, '');
      const uid = token ? await userFromToken(token) : null;
      const mine = uid ? await hget(boardKey(route.lang, route.date), uid) : null;
      return send(res, 200, { ...route, board: await board(route.lang, route.date), mine: mine && { ms: mine.ms, portals: mine.portals }, persistent });
    }

    if (req.method !== 'POST') return send(res, 405, { code: 'server', error: 'Nicht erlaubt' });
    const uid = await userFromToken((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (!uid) return send(res, 401, { code: 'login', error: 'Bitte zuerst anmelden.' });
    const body = await readBody(req);

    if (a === 'start') {
      const route = dailyRoute(body.lang || 'de');
      const runId = randomUUID();
      await setJson(`wikiseum:run:${runId}`, { uid, t0: Date.now(), ...route }, RUN_TTL);
      return send(res, 200, { runId, ...route });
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
      const bk = boardKey(run.lang, run.date);
      const prev = await hget(bk, uid);
      const better = !prev || ms < prev.ms || (ms === prev.ms && portals < prev.portals);
      const name = cleanName(body.name);
      if (better) await hset(bk, uid, { name, ms, portals, at: Date.now() }, BOARD_TTL);
      else if (prev.name !== name) await hset(bk, uid, { ...prev, name }, BOARD_TTL);
      const list = await board(run.lang, run.date);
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
