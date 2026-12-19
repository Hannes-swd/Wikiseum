// Echtzeit-Treffpunkt: Besucher im selben Flügel (Artikel + Sprache + Seed) sehen sich.
// Läuft lokal in server.js und auf Vercel in api/ws.js.
// Mit REDIS_URL (Vercel Marketplace) werden Nachrichten zwischen allen Server-Instanzen verteilt,
// ohne Redis nur innerhalb einer Instanz.
import { WebSocketServer } from 'ws';
import { randomUUID } from 'crypto';

const CHANNEL = 'wikiseum';
const INST = randomUUID();
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const EMOTES = new Set(['wave', 'thumbs', 'dance', 'jump', 'yes', 'no']);

export function attachHub(server, { path } = {}) {
  const wss = new WebSocketServer({ server, path, maxPayload: 2048 });
  const clients = new Map(); // ws -> { id, wing, name, color }
  let pub = null;

  const deliver = (msg) => {
    const data = JSON.stringify(msg);
    for (const [ws, c] of clients) {
      if (c.wing === msg.wing && c.id !== msg.id && ws.readyState === 1) ws.send(data);
    }
  };
  const broadcast = (msg) => {
    deliver(msg);
    if (pub) pub.publish(CHANNEL, JSON.stringify({ ...msg, inst: INST })).catch(() => {});
  };

  const url = process.env.REDIS_URL || process.env.KV_URL;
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
    const c = { id: randomUUID().slice(0, 8), wing: null, name: 'Besucher', color: '#888888' };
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
        broadcast({ t: 's', id: c.id, wing: c.wing, n: c.name, c: c.color,
          x: num(m.x, -1e4, 1e4), z: num(m.z, -1e4, 1e4), y: num(m.y, -100, 100), a: num(m.a, 0, 2) | 0, h: num(m.h, 0, 10), tm: num(m.tm, 0, 1e13) });
      } else if (m.t === 'e' && c.wing && EMOTES.has(m.k)) {
        broadcast({ t: 'e', id: c.id, wing: c.wing, k: m.k });
      }
    });
    ws.on('close', () => {
      clients.delete(ws);
      if (c.wing) broadcast({ t: 'bye', id: c.id, wing: c.wing });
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
