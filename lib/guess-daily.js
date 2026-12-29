import { randomInt } from 'node:crypto';
import { today } from './daily.js';
import { getJson, setJson, firstJson } from './store.js';
import { pool, norm, aliases, loadPage, puzzlePage, resolveTopic } from './guess.js';
import { isBlockedTitle } from '../js/safe.js';

const dayKey = lang => 'guess-day:' + lang + ':' + today();
const ttl = 172800;

export async function makePuzzle(lang, chosen = '', exclude = []) {
  const seeds = chosen ? [chosen] : pool.filter(title => !exclude.includes(title));
  for (let i = 0; i < 5 && seeds.length; i++) {
    const [seed] = seeds.splice(randomInt(seeds.length), 1);
    const title = chosen || await resolveTopic(seed, lang);
    if (!title || isBlockedTitle(title)) continue;
    const raw = await loadPage(lang, title).catch(() => null);
    if (!raw || raw.sections.length < 3 || raw.title.includes(':')) continue;
    const answers = aliases(raw.title, title, seed);
    if (answers.some(a => !norm(a) || exclude.some(b => norm(a) === norm(b)))) continue;
    const page = puzzlePage(raw, answers, true);
    if (page.sections.length < 3 || page.sections[0].links.length < 2 || !page.sections[0].paragraphs.length) continue;
    return {answers, page, lang, names:raw.alternateNames, filtered:true};
  }
  throw Error('unavailable');
}

export function currentPuzzle(lang) {
  return getJson(dayKey(lang));
}

export async function dailyPuzzle(lang) {
  const key = dayKey(lang);
  return await getJson(key) || firstJson(key, await makePuzzle(lang), ttl);
}

export async function changeDailyPuzzle(lang, title) {
  const key = dayKey(lang);
  const old = await getJson(key);
  const puzzle = await makePuzzle(lang, title, title ? [] : old?.answers || []);
  if (key !== dayKey(lang)) throw Error('date changed');
  await setJson(key, puzzle, ttl);
}
