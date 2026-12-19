// Lokaler Webserver: node server.js  ->  http://localhost:8080
// Liefert die Seite aus und stellt unter /api/ws denselben Mehrspieler-Treffpunkt bereit wie Vercel.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { attachHub } from './lib/hub.js';
import configHandler from './api/config.js';

// .env.local (von `vercel env pull`) lokal einlesen
try {
  for (const line of fs.readFileSync(new URL('./.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
} catch {}

const PORT = process.env.PORT || 8080;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.glb': 'model/gltf-binary' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/api/config') return configHandler(req, res);
  if (p === '/api/game') return import('./api/game.js').then((m) => m.default(req, res));
  if (p === '/api/admin') return import('./api/admin.js').then((m) => m.default(req, res));
  // keine versteckten Dateien (.env.local) und keinen Server-Code ausliefern
  if (/\/\.|^\/(node_modules|lib|api)\//.test(p)) { res.writeHead(404); return res.end('Nicht gefunden'); }
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Nicht gefunden'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
attachHub(server, { path: '/api/ws' });
server.listen(PORT, () => console.log(`Wikiseum läuft auf http://localhost:${PORT}`));
