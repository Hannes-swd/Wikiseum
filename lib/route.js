// Strecke des Tages-Speedruns: eine Strecke für alle (englische Titel), automatisch aus der Liste
// oder von einem Admin festgelegt. Für jede Sprache wird sie über die Sprachlinks übersetzt.
import { dailyRoute, today } from './daily.js';
import { translate } from './wikicheck.js';
import { generateRoute } from './routegen.js';
import { getJson, setJson, del } from './store.js';

const overrideKey = (date) => `wikiseum:daily-override:${date}`;
const LANGS = ['de', 'en', 'fr', 'es', 'it', 'nl'];

// Englische Strecke von heute
// Automatische Strecke des Tages: einmal erzeugt, dann gespeichert, damit alle dieselbe haben
const genKey = (date) => `wikiseum:daily-gen:${date}`;
const genRunning = new Map();
async function autoRoute(date) {
  const saved = await getJson(genKey(date));
  if (saved) return saved;
  if (!genRunning.has(date)) {
    genRunning.set(date, generateRoute(`daily|${date}`, date)
      .then(async (r) => { const v = { start: r.start, target: r.target }; await setJson(genKey(date), v, 3 * 24 * 3600); return v; })
      .catch(() => dailyRoute(date))
      .finally(() => setTimeout(() => genRunning.delete(date), 60000)));
  }
  return genRunning.get(date);
}

// Strecke in einer Sprache (für den Wettlauf): englische Strecke übersetzen
export async function routeIn(lang, start, target) { return inLang(lang, start, target); }

export async function baseRoute(date = today()) {
  const auto = await autoRoute(date);
  const o = await getJson(overrideKey(date));
  return o ? { date, start: o.start, target: o.target, custom: true, auto: { start: auto.start, target: auto.target } }
    : { date, start: auto.start, target: auto.target, custom: false, auto: { start: auto.start, target: auto.target } };
}

// Übersetzungen merken (ändern sich praktisch nie)
const memo = new Map();
async function inLang(lang, start, target) {
  if (lang === 'en') return { start, target };
  const key = `${lang}|${start}|${target}`;
  if (memo.has(key)) return memo.get(key);
  let r = null;
  try {
    const m = await translate('en', lang, [start, target]);
    if (m.get(start) && m.get(target)) r = { start: m.get(start), target: m.get(target) };
  } catch { return null; }
  memo.set(key, r);
  return r;
}

// Strecke in der Sprache des Spielers. Fehlt eine Übersetzung, wird auf Englisch gespielt.
export async function currentRoute(lang) {
  const base = await baseRoute();
  const want = LANGS.includes(lang) ? lang : 'en';
  const tr = await inLang(want, base.start, base.target);
  const play = tr ? { lang: want, ...tr } : { lang: 'en', start: base.start, target: base.target };
  return { ...play, date: base.date, en: { start: base.start, target: base.target }, custom: base.custom, auto: base.auto };
}

export async function setRoute(start, target) {
  await setJson(overrideKey(today()), { start, target }, 3 * 24 * 3600);
}
export async function resetRoute() {
  await del(overrideKey(today()));
}
