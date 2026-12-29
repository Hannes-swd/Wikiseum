// Wikipedia laden und in Museums-Inhalte zerlegen.
// Nutzt die offene MediaWiki-API (kein Schlüssel nötig, CORS über origin=*).

import { isBlockedTitle, isBlockedCategory, isBlockedImage } from './safe.js';

const cache = new Map();

const api = (lang) => `https://${lang}.wikipedia.org/w/api.php`;

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function searchTitles(lang, query) {
  if (!query.trim()) return [];
  const url = `${api(lang)}?action=opensearch&format=json&origin=*&namespace=0&limit=8&search=${encodeURIComponent(query)}`;
  const data = await getJson(url);
  return (data[1] || []).filter((t) => !isBlockedTitle(t));
}

// Echte Artikel zu einer Eingabe: Titel, Kurzbeschreibung, kleines Bild.
// Weiterleitungen werden aufgelöst, damit nur tatsächlich vorhandene Seiten erscheinen.
const PAGE_PROPS = '&prop=pageimages|description&piprop=thumbnail&pithumbsize=96&pilimit=10&redirects=1';
function toPages(data) {
  const pages = (data.query?.pages || []).filter((p) => !p.missing && p.ns === 0);
  pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const seen = new Set();
  return pages.filter((p) => !isBlockedTitle(p.title) && !seen.has(p.title) && seen.add(p.title))
    .map((p) => ({ title: p.title, desc: p.description || '', thumb: p.thumbnail?.source || '' }));
}
export async function searchPages(lang, query) {
  const q = query.trim();
  if (!q) return [];
  const base = `${api(lang)}?action=query&format=json&formatversion=2&origin=*${PAGE_PROPS}`;
  let pages = toPages(await getJson(`${base}&generator=prefixsearch&gpsnamespace=0&gpslimit=8&gpssearch=${encodeURIComponent(q)}`));
  if (!pages.length) {
    // Tippfehler: Volltextsuche als Ersatz
    pages = toPages(await getJson(`${base}&generator=search&gsrnamespace=0&gsrlimit=6&gsrsearch=${encodeURIComponent(q)}`));
  }
  return pages.slice(0, 7);
}
export async function pageInfo(lang, title) {
  const base = `${api(lang)}?action=query&format=json&formatversion=2&origin=*${PAGE_PROPS}`;
  return toPages(await getJson(`${base}&titles=${encodeURIComponent(title)}`))[0] || null;
}

export async function randomTitle(lang) {
  const url = `${api(lang)}?action=query&format=json&origin=*&list=random&rnnamespace=0&rnlimit=10`;
  const data = await getJson(url);
  const ok = data.query.random.map((r) => r.title).filter((t) => !isBlockedTitle(t));
  return ok[0] || data.query.random[0].title;
}

// Vorschaubilder für viele Artikel auf einmal (für die Portale), je 50 Titel pro Anfrage.
const thumbCache = new Map();
const delays = [500, 1500, 3500];

// Missing metadata and failed image downloads share one retry budget.
export function retryThumb(attempt, retry) {
  if (attempt < delays.length) setTimeout(() => retry(attempt + 1), delays[attempt]);
}

export function thumbUrl(url, attempt) {
  if (!attempt) return url;
  const src = new URL(url, document.baseURI);
  src.searchParams.set('retry', attempt);
  return src.href;
}

export async function fetchThumbs(lang, titles, deliver, active, attempt = 0) {
  const found = new Map(), todo = [];
  for (const title of new Set(titles)) {
    const cached = thumbCache.get(lang + ':' + title);
    if (cached) found.set(title, cached);
    else todo.push(title);
  }
  if (found.size && active()) deliver(found, attempt);
  for (let i = 0; i < todo.length && active(); i += 50) {
    const batch = todo.slice(i, i + 50);
    const url = `${api(lang)}?action=query&format=json&formatversion=2&origin=*&redirects=1` +
      `&prop=pageimages&piprop=thumbnail&pilimit=50&pithumbsize=330&titles=${encodeURIComponent(batch.join('|'))}`;
    const images = new Map();
    try {
      const res = await fetch(url, {cache: attempt ? 'reload' : 'default'});
      if (!res.ok) throw Error(res.status);
      const {query} = await res.json();
      const names = new Map([...query.normalized || [], ...query.redirects || []].map(r => [r.from,r.to]));
      const pages = new Map((query.pages || []).map(p => [p.title,p.thumbnail?.source]));
      for (const title of batch) {
        let name = title;
        for (let n = 0; names.has(name) && n < 10; n++) name = names.get(name);
        const src = pages.get(name);
        if (!src) continue;
        thumbCache.set(lang + ':' + title, src);
        images.set(title, src);
      }
    } catch { /* Retry only the missing titles below. */ }
    if (!active()) return;
    if (images.size) deliver(images, attempt);
    const missing = batch.filter(title => !images.has(title));
    if (missing.length) retryThumb(attempt, next => {
      if (active()) fetchThumbs(lang, missing, deliver, active, next);
    });
  }
}

// Abschnitte, die nur Quellen/Verweise sind, werden kein eigener Raum.
const SKIP_SECTIONS = new Set([
  'einzelnachweise', 'literatur', 'weblinks', 'anmerkungen', 'quellen', 'fußnoten', 'belege',
  'references', 'external links', 'further reading', 'notes', 'bibliography', 'sources',
  'citations', 'footnotes', 'notes and references', 'références', 'liens externes',
  'bibliographie', 'notes et références', 'referencias', 'enlaces externos', 'bibliografía',
  'note', 'bibliografia', 'collegamenti esterni', 'voci correlate', 'filmografie', 'diskografie',
]);

const SKIP_SELECTOR = [
  'style', 'script', 'sup.reference', '.mw-ref', '.reference', '.mw-editsection',
  '.hatnote', '.navigation-not-searchable', '.noprint', '.navbox', '.metadata',
  '.mw-references-wrap', '.reflist', '.references', '.sisterproject', '#normdaten',
  '.toc', '#toc', '.mw-empty-elt', '.ambox', '.box-Ausbaufähig', '.mw-kartographer-maplink',
].join(',');

const BAD_NS = /^(Datei|File|Bild|Image|Kategorie|Category|Wikipedia|WP|Hilfe|Help|Portal|Spezial|Special|Vorlage|Template|Benutzer|User|Diskussion|Talk|Modul|Module|MediaWiki|Draft|Fichier|Catégorie|Archivo|Categoría|Plantilla|Aide|Ayuda)(\s|_)?[^:]*:/i;

function cleanText(el) {
  return (el.textContent || '')
    .replace(/\[\d+\]|\[[a-z]\]|\[Anm\.\s*\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectLinks(el, into) {
  el.querySelectorAll('a[href^="/wiki/"]').forEach((a) => {
    if (a.classList.contains('new') || a.classList.contains('mw-file-description')) return;
    let t = a.getAttribute('href').slice(6).split('#')[0];
    try { t = decodeURIComponent(t); } catch { return; }
    t = t.replace(/_/g, ' ').trim();
    if (!t || BAD_NS.test(t) || isBlockedTitle(t)) return;
    into.push(t);
  });
}

function bestImageUrl(img) {
  const fileW = parseInt(img.getAttribute('data-file-width') || '0', 10);
  let src = img.getAttribute('src') || '';
  const srcset = img.getAttribute('srcset');
  if (srcset) {
    const parts = srcset.split(',').map((s) => s.trim().split(' ')[0]);
    src = parts[parts.length - 1] || src;
  }
  if (src.startsWith('//')) src = 'https:' + src;
  // Etwas größere Vorschau anfordern (500px ist eine Standardgröße von Wikimedia).
  if (fileW >= 500 && /\/\d+px-/.test(src)) src = src.replace(/\/\d+px-/, '/500px-');
  return src;
}

function extractImages(el, into) {
  const imgs = el.matches && el.matches('img') ? [el] : el.querySelectorAll('img');
  imgs.forEach((img) => {
    const fw = parseInt(img.getAttribute('data-file-width') || '0', 10);
    const fh = parseInt(img.getAttribute('data-file-height') || '0', 10);
    const w = parseInt(img.getAttribute('width') || '0', 10);
    if (fw < 120 || fh < 80 || w < 60) return; // Icons, Flaggen usw.
    if (isBlockedImage(img.getAttribute('src')) || isBlockedImage(img.getAttribute('alt'))) return;
    const holder = img.closest('figure, .thumb, .gallerybox, li, td') || el;
    const capEl = holder.querySelector('figcaption, .thumbcaption, .gallerytext');
    let caption = capEl ? cleanText(capEl) : (img.getAttribute('alt') || '');
    if (/^(Datei|File):/i.test(caption)) caption = '';
    const fileLink = img.closest('a');
    let file = '';
    if (fileLink && fileLink.getAttribute('href')) {
      try { file = decodeURIComponent(fileLink.getAttribute('href').split('/').pop()); } catch { /* ignore */ }
    }
    if (isBlockedImage(file) || isBlockedTitle(caption)) return;
    into.push({ src: bestImageUrl(img), caption, w: fw, h: fh, file });
  });
}

function newSection(title, level, parent) {
  return { title, level, parent, paragraphs: [], images: [], links: [], facts: [] };
}

// Artikel-Cache: hält auch laufende Anfragen, damit Vorladen und Reisen dieselbe Anfrage teilen.
const CACHE_MAX = 60;
function remember(key, value) {
  cache.delete(key);
  cache.set(key, value);
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
}
export function loadArticle(lang, title) {
  const key = lang + ':' + title;
  if (cache.has(key)) { const v = cache.get(key); remember(key, v); return v; }
  const p = fetchArticle(lang, title, key).catch((e) => { cache.delete(key); throw e; });
  remember(key, p);
  return p;
}
export const isArticleCached = (lang, title) => cache.has(lang + ':' + title);

async function fetchArticle(lang, title, key) {

  const url = `${api(lang)}?action=parse&format=json&formatversion=2&origin=*&redirects=1` +
    `&prop=text|displaytitle|properties|categories&disableeditsection=1&disabletoc=1&page=${encodeURIComponent(title)}`;
  const data = await getJson(url);
  if (data.error) throw new Error(data.error.info || 'Artikel nicht gefunden');

  const doc = new DOMParser().parseFromString(data.parse.text, 'text/html');
  const root = doc.querySelector('.mw-parser-output') || doc.body;
  root.querySelectorAll(SKIP_SELECTOR).forEach((n) => n.remove());

  const lead = newSection(data.parse.title, 1, null);
  const sections = [lead];
  let current = lead;
  let lastH2 = lead;
  let skipping = false;

  for (const el of Array.from(root.children)) {
    // Überschriften: <div class="mw-heading mw-headingN"><hN>…  oder direkt <hN>
    let hEl = null;
    if (/^H[2-6]$/.test(el.tagName)) hEl = el;
    else if (el.classList.contains('mw-heading')) hEl = el.querySelector('h2,h3,h4,h5,h6');
    if (hEl) {
      const level = parseInt(hEl.tagName[1], 10);
      const htitle = cleanText(hEl);
      if (level === 2) skipping = SKIP_SECTIONS.has(htitle.toLowerCase());
      if (skipping) continue;
      if (level === 2) {
        current = newSection(htitle, 2, lead);
        lastH2 = current;
        sections.push(current);
      } else if (level === 3) {
        current = newSection(htitle, 3, lastH2);
        sections.push(current);
      } else {
        current.paragraphs.push('▸ ' + htitle);
      }
      continue;
    }
    if (skipping) continue;

    const tag = el.tagName;
    if (tag === 'P') {
      const t = cleanText(el);
      if (t.length > 25) current.paragraphs.push(t);
      collectLinks(el, current.links);
      extractImages(el, current.images);
    } else if (tag === 'UL' || tag === 'OL' || tag === 'DL') {
      if (el.classList.contains('gallery')) {
        extractImages(el, current.images);
        continue;
      }
      const items = Array.from(el.querySelectorAll(':scope > li, :scope > dd, :scope > dt'))
        .map(cleanText).filter((t) => t.length > 2).slice(0, 25);
      if (items.length) current.paragraphs.push(items.map((t) => '• ' + t).join('\n'));
      collectLinks(el, current.links);
    } else if (tag === 'TABLE') {
      extractImages(el, current.images);
      // Steckbrief (Infobox) aus zweispaltigen Zeilen
      if (current === lead && lead.facts.length === 0) {
        el.querySelectorAll('tr').forEach((tr) => {
          const cells = tr.querySelectorAll(':scope > th, :scope > td');
          if (cells.length === 2 && lead.facts.length < 14) {
            const k = cleanText(cells[0]); const v = cleanText(cells[1]);
            if (k && v && k.length < 40 && v.length < 120) lead.facts.push([k, v]);
          }
        });
      }
      collectLinks(el, current.links);
    } else if (tag === 'FIGURE' || el.classList.contains('thumb') || el.classList.contains('tmulti') ||
               el.classList.contains('gallery') || tag === 'DIV') {
      extractImages(el, current.images);
      collectLinks(el, current.links);
    } else if (tag === 'BLOCKQUOTE') {
      const t = cleanText(el);
      if (t.length > 10) current.paragraphs.push('„' + t + '“');
      collectLinks(el, current.links);
    }
  }

  // Leere Abschnitte (z.B. nur Überschrift über Unterabschnitten) behalten, wenn sie Kinder haben.
  const hasChild = new Set(sections.filter((s) => s.parent).map((s) => s.parent));
  const finalSections = sections.filter((s) =>
    s === lead || s.paragraphs.length || s.images.length || s.links.length || hasChild.has(s));

  // Links global entdoppeln: jeder Link wird nur einmal (im ersten Abschnitt) zur Tür.
  const seen = new Set([data.parse.title]);
  const seenImg = new Set();
  for (const s of finalSections) {
    s.links = s.links.filter((l) => (seen.has(l) ? false : (seen.add(l), true)));
    s.images = s.images.filter((i) => (seenImg.has(i.src) ? false : (seenImg.add(i.src), true)));
  }

  const displayTitle = cleanText(new DOMParser().parseFromString(data.parse.displaytitle || data.parse.title, 'text/html').body) || data.parse.title;
  // Wikidata-ID (für besondere Raum-Designs); kommt je nach API-Version als Objekt oder Liste
  const pr = data.parse.properties || {};
  const qid = (Array.isArray(pr) ? (pr.find((p) => p.name === 'wikibase_item') || {})['*'] : pr.wikibase_item) || null;
  // Jugendschutz: Artikel zu Sexualität usw. werden gesperrt (Titel oder Kategorie)
  const cats = (data.parse.categories || []).map((c) => c.category || c['*'] || '');
  const blocked = isBlockedTitle(data.parse.title) || isBlockedTitle(title) || cats.some(isBlockedCategory);
  const article = { lang, title: data.parse.title, displayTitle, qid, blocked, sections: finalSections };
  remember(lang + ':' + data.parse.title, Promise.resolve(article));
  return article;
}
