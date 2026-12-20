import { isBlockedTitle } from '../js/safe.js';
// Streckengenerator für Wettlauf und Tages-Speedrun.
//  1. Start: ein bekannter Artikel aus den meistgelesenen Seiten der englischen Wikipedia (Aufrufzahlen von Wikimedia).
//  2. Ziel: vom Start aus 3 Schritte über Links aus der Einleitung wandern (die hängen sicher als Portale in der Eingangshalle).
//     Nur längere, echte Artikel; kein Datum, keine Liste, keine Begriffsklärung.
//  3. Das Ziel darf nicht direkt vom Start verlinkt sein und muss in den anderen Sprachen existieren.
// Mit demselben Seed kommt dieselbe Strecke heraus (solange Wikipedia gleich bleibt; der Tageslauf wird zusätzlich gespeichert).
const UA = 'Wikiseum/1.0 (https://wikiseum.hannes-swd.com)';
const LANGS = ['de', 'fr', 'es', 'it', 'nl'];
const STEPS = 3;
const MIN_LENGTH = 15000;

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
const api = (params) => {
  const u = new URL('https://en.wikipedia.org/w/api.php');
  for (const [k, v] of Object.entries({ format: 'json', formatversion: '2', ...params })) u.searchParams.set(k, v);
  return get(u);
};

// Viele Abfragen, aber höchstens 6 gleichzeitig (sonst bremst Wikipedia)
async function mapLimit(items, fn, limit = 6) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]).catch(() => false); }
  }));
  return out;
}

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = hash(seed);
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const BAD = /^(List of|Lists of|Deaths in|\d{1,4}(s| BC| AD)?$|.* \(disambiguation\)$|.*\d{4} in |Wikipedia|Main Page)/i;
const okTitle = (t) => !BAD.test(t) && !isBlockedTitle(t) && !t.includes(':') && !/^\d/.test(t);

// Meistgelesene Artikel an einem festen Tag (vor 3 Tagen, damit die Zahlen fertig sind)
const topCache = new Map();
const knownCache = new Map();
async function topPages(day) {
  if (topCache.has(day)) return topCache.get(day);
  const [y, m, d] = day.split('-');
  const j = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia.org/all-access/${y}/${m}/${d}`);
  const list = (j.items?.[0]?.articles || []).map((a) => a.article.replace(/_/g, ' ')).filter(okTitle).slice(0, 300);
  topCache.set(day, list);
  return list;
}
function dayBefore(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// Links aus der Einleitung eines Artikels
async function leadLinks(title) {
  const j = await api({ action: 'parse', page: title, prop: 'links', section: '0', redirects: '1' });
  return [...new Set((j.parse?.links || []).filter((l) => l.ns === 0 && l.exists).map((l) => l.title))].filter(okTitle);
}
// Davon nur längere Artikel, die keine Begriffsklärung sind
async function solid(titles) {
  const out = [];
  for (let i = 0; i < titles.length; i += 50) {
    const j = await api({ action: 'query', prop: 'info|pageprops', ppprop: 'disambiguation', redirects: '1', titles: titles.slice(i, i + 50).join('|') });
    for (const p of j.query?.pages || []) if (!p.missing && p.ns === 0 && p.length >= MIN_LENGTH && !p.pageprops) out.push(p);
  }
  // längste zuerst: große Artikel sind die bekannten, zentralen Themen
  return out.sort((a, b) => b.length - a.length || (a.title < b.title ? -1 : 1)).map((p) => p.title);
}
// Bekannt genug als Ziel? Durchschnittliche Aufrufe pro Tag der letzten 30 Tage
const MIN_VIEWS = 4000;
// sehr große Sammelthemen (United States, World War II …) sind von überall erreichbar: zu leicht
const MAX_VIEWS = 25000;
async function famous(titles) {
  const out = [];
  for (let i = 0; i < titles.length; i += 20) {
    const j = await api({ action: 'query', prop: 'pageviews', pvipdays: '30', redirects: '1', titles: titles.slice(i, i + 20).join('|') });
    for (const p of j.query?.pages || []) {
      const v = Object.values(p.pageviews || {}).filter((x) => x != null);
      if (v.length && v.reduce((a, b) => a + b, 0) / v.length >= MIN_VIEWS && v.reduce((a, b) => a + b, 0) / v.length <= MAX_VIEWS) out.push(p.title);
    }
  }
  return titles.filter((t) => out.includes(t));
}

// Weltweit bekannt? In wie vielen Sprachen gibt es den Artikel (z. B. Eiffelturm ~180, Hailee Steinfeld ~50)
const MIN_LANGS = 80;
// Über Wikidata: 50 Artikel pro Abfrage. Ergebnis: Set der Titel, die in allen unseren Sprachen
// und in mindestens MIN_LANGS Wikipedias existieren.
const NOT_WP = new Set(['commonswiki', 'specieswiki', 'metawiki', 'wikidatawiki', 'mediawikiwiki', 'sourceswiki', 'outreachwiki', 'wikimaniawiki']);
const knownMemo = new Map();
async function knownSet(titles) {
  const todo = [...new Set(titles)].filter((t) => !knownMemo.has(t));
  for (let i = 0; i < todo.length; i += 50) {
    const part = todo.slice(i, i + 50);
    const u = new URL('https://www.wikidata.org/w/api.php');
    for (const [k, v] of Object.entries({ action: 'wbgetentities', format: 'json', sites: 'enwiki', props: 'sitelinks', titles: part.join('|') })) u.searchParams.set(k, v);
    const j = await get(u);
    for (const t of part) knownMemo.set(t, false);
    for (const e of Object.values(j.entities || {})) {
      const sl = e.sitelinks || {};
      const en = sl.enwiki?.title;
      if (!en) continue;
      const wps = Object.keys(sl).filter((k) => k.endsWith('wiki') && !NOT_WP.has(k));
      knownMemo.set(en, LANGS.every((l) => sl[`${l}wiki`]) && wps.length >= MIN_LANGS);
    }
  }
  return new Set(titles.filter((t) => knownMemo.get(t)));
}
const inAllLangs = async (t) => (await knownSet([t])).has(t);

/** Strecke aus einem Seed. date = Tag, von dem die Aufrufzahlen kommen (JJJJ-MM-TT). */
export async function generateRoute(seed, date) {
  const rand = rng(seed);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const top = await topPages(dayBefore(date, 3));
  if (!top.length) throw new Error('keine Aufrufzahlen');
  // Start: weltweit bekannte Artikel unter den meistgelesenen (parallel geprüft, Ergebnis je Tag gemerkt)
  const key = dayBefore(date, 3);
  if (!knownCache.has(key)) {
    const ok = await knownSet(top);
    const list = top.filter((t) => ok.has(t));
    if (!list.length) throw new Error('keine bekannten Artikel');
    knownCache.set(key, list);
  }
  const known = knownCache.get(key);
  if (!known.length) throw new Error('keine bekannten Artikel');
  for (let attempt = 0; attempt < 20; attempt++) {
    const start = pick(known);
    try {
      const startOk = (await solid([start]))[0];
      if (!startOk || !(await inAllLangs(startOk))) continue;
      const direct = new Set(await leadLinks(startOk));
      const path = [startOk];
      let cur = startOk;
      for (let s = 0; s < STEPS; s++) {
        const links = (await solid((await leadLinks(cur)).slice(0, 150))).filter((t) => !path.includes(t) && !direct.has(t) || s === 0 && !path.includes(t));
        // letzter Schritt: nur Ziele, die viele Leute kennen
        const pool = s === STEPS - 1 ? await famous(links.filter((t) => !direct.has(t)).slice(0, 60)) : links.slice(0, 15);
        if (!pool.length) { cur = null; break; }
        if (s === STEPS - 1) {
          // Ziel: zufällige Reihenfolge, das erste weltweit bekannte nehmen
          const order = pool.slice(0, 30).map((t) => [rand(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
          cur = null;
          const ok = await knownSet(order);
          cur = order.find((t) => ok.has(t)) || null;
          if (!cur) break;
        } else cur = pick(pool.slice(0, 15));
        path.push(cur);
      }
      if (!cur || direct.has(cur)) continue;

      return { start: startOk, target: cur, path };
    } catch { /* nächster Versuch */ }
  }
  throw new Error('keine Strecke gefunden');
}
