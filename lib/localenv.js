// Nur lokal (server.js): .env.local (von `vercel env pull`) einlesen, bevor andere Module starten.
import fs from 'fs';

try {
  for (const line of fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
} catch { /* keine .env.local */ }
