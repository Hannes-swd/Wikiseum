// Echtzeit-Treffpunkt: Besucher im selben Flügel (Artikel + Sprache + Seed) sehen sich.
// Läuft lokal in server.js und auf Vercel in api/ws.js.
// Mit REDIS_URL (Vercel Marketplace) werden Nachrichten zwischen allen Server-Instanzen verteilt,
// ohne Redis nur innerhalb einer Instanz.
import { WebSocketServer } from 'ws';
import { randomUUID } from 'crypto';
import { userFromToken } from './auth.js';
import { isAdmin } from './admin.js';
import { hset, hgetall, hdel } from './store.js';

// Wettlauf-Räume: höchstens so viele Spieler (über alle Server-Instanzen, in Redis gezählt)
const MAX_RACERS = 20;
const roomKey = (code) => `wikiseum:race:${code}`;
const ROOM_TTL = 6 * 3600;
const STALE_MS = 10 * 60 * 1000;

const CHANNEL = 'wikiseum';
const INST = randomUUID();
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const EMOTES = new Set(['wave', 'thumbs', 'dance', 'jump', 'yes', 'no']);
// Wettlauf zu zweit: Nachrichten innerhalb eines Raums (Code), nur für angemeldete Spieler
const RACE_KINDS = new Set(['info', 'ready', 'start', 'prog', 'done', 'leave']);

export function attachHub(server, { path } = {}) {
  const wss = new WebSocketServer({ server, path, maxPayload: 8192 });
  const clients = new Map(); // ws -> { id, wing, name, color }
  let pub = null;

  const deliver = (msg) => {
    const data = JSON.stringify(msg);
    for (const [ws, c] of clients) {
      if (c.id === msg.id || ws.readyState !== 1) continue;
      if (msg.race ? c.race === msg.race : c.wing === msg.wing) ws.send(data);
    }
  };
  const broadcast = (msg) => {
    deliver(msg);
    if (pub) pub.publish(CHANNEL, JSON.stringify({ ...msg, inst: INST })).catch(() => {});
  };

  // nur echte Adressen (während der Einrichtung steht dort ein Platzhalter)
const url = [process.env.REDIS_URL, process.env.KV_URL].find((u) => /^rediss?:\/\//.test(u || '')) || null;
  if (url) {
    (async () => {
      try {
        const { createClient } = await import('redis');
        const p = createClient({ url });
        const s = p.duplicate();
        p.on('error', () => {}); s.on('error', () => {});
        await Promise.all([p.connect(), s.connect()]);
        await s.subscribe(CHANNEL, (raw) => {
          try { const m = JSON.parse(raw); if (m.inst !== INST) { delete m.inst; deliver(m); } } catch {}
        });
        pub = p;
      } catch (e) { console.error('Redis nicht erreichbar, nur lokale Verteilung:', e.message); }
    })();
  }

  wss.on('connection', (ws) => {
    const c = { id: randomUUID().slice(0, 8), wing: null, name: 'Besucher', color: '#888888', race: null };
    const leaveRace = () => {
      if (!c.race) return;
      broadcast({ t: 'r-bye', id: c.id, race: c.race });
      hdel(roomKey(c.race), c.id).catch(() => {});
      c.race = null;
    };
    clients.set(ws, c);
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    let budget = 30, refill = Date.now();
    ws.send(JSON.stringify({ t: 'welcome', id: c.id }));

    ws.on('message', (raw) => {
      const now = Date.now();
      budget = Math.min(30, budget + (now - refill) * 0.03); refill = now;
      if (--budget < 0) return; // höchstens ~30 Nachrichten pro Sekunde
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (m.t === 'hello') {
        const wing = str(m.wing, 300) || null;
        if (c.wing && c.wing !== wing) broadcast({ t: 'bye', id: c.id, wing: c.wing });
        c.wing = wing;
        c.name = str(m.name, 24).trim() || 'Besucher';
        c.color = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#888888';
      } else if (m.t === 's' && c.wing) {
        broadcast({ t: 's', id: c.id, wing: c.wing, n: c.name, c: c.color, ad: c.admin ? 1 : 0,
          x: num(m.x, -1e4, 1e4), z: num(m.z, -1e4, 1e4), y: num(m.y, -100, 100), a: num(m.a, 0, 2) | 0, h: num(m.h, 0, 10), tm: num(m.tm, 0, 1e13) });
      } else if (m.t === 'auth') {
        // angemeldet: Admin-Symbol für die anderen
        userFromToken(m.token).then(async (uid) => { c.admin = uid ? await isAdmin(uid) : false; });
      } else if (m.t === 'r-join') {
        const code = str(m.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
        // Konto ist freiwillig: ohne Anmeldung spielt man als Gast mit seinem Namen
        (m.token ? userFromToken(m.token).catch(() => null) : Promise.resolve(null)).then(async (uid) => {
          if (!code) return;
          // voll? (alte Einträge von abgebrochenen Verbindungen zählen nicht)
          const members = await hgetall(roomKey(code)).catch(() => ({}));
          const active = Object.entries(members).filter(([id, t]) => id !== c.id && Date.now() - t < STALE_MS).length;
          if (active >= MAX_RACERS) { ws.send(JSON.stringify({ t: 'r-err', code: 'full', error: 'Raum ist voll.' })); return; }
          // Admin-Stern auch in der Lobby, ohne auf die Anmelde-Meldung zu warten
          c.admin = uid ? await isAdmin(uid).catch(() => false) : false;
          leaveRace();
          hset(roomKey(code), c.id, Date.now(), ROOM_TTL).catch(() => {});
          c.race = code; c.uid = uid || 'guest:' + c.id;
          c.name = str(m.name, 24).trim() || c.name;
          ws.send(JSON.stringify({ t: 'r-ok', code, id: c.id }));
          broadcast({ t: 'r-hi', id: c.id, race: code, name: c.name, ad: c.admin ? 1 : 0 });
        });
      } else if (m.t === 'r-leave') {
        leaveRace();
      } else if (m.t === 'r-msg' && c.race && RACE_KINDS.has(m.k)) {
        const d = m.d && typeof m.d === 'object' ? m.d : {};
        if (JSON.stringify(d).length > 1200) return;
        broadcast({ t: 'r-msg', id: c.id, race: c.race, name: c.name, ad: c.admin ? 1 : 0, k: m.k, d });
        hset(roomKey(c.race), c.id, Date.now(), ROOM_TTL).catch(() => {}); // noch da
      } else if (m.t === 'e' && c.wing && EMOTES.has(m.k)) {
        broadcast({ t: 'e', id: c.id, wing: c.wing, k: m.k });
      } else if (m.t === 'chat' && c.wing) {
        // Chat im selben Flügel: kurz, ohne Steuerzeichen, höchstens eine Nachricht pro Sekunde
        const text = str(m.text, 120).replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
        if (!text || now - (c.lastChat || 0) < 1000) return;
        c.lastChat = now;
        broadcast({ t: 'chat', id: c.id, wing: c.wing, n: c.name, ad: c.admin ? 1 : 0, text });
      }
    });
    ws.on('close', () => {
      clients.delete(ws);
      if (c.wing) broadcast({ t: 'bye', id: c.id, wing: c.wing });
      leaveRace();
    });
  });

  const beat = setInterval(() => {
    for (const ws of clients.keys()) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false; ws.ping();
    }
  }, 25000);
  beat.unref?.();
  return wss;
}
