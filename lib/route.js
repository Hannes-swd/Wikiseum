// Strecke des Tages-Speedruns: automatisch aus der Liste oder von einem Admin festgelegt.
import { dailyRoute, today } from './daily.js';
import { getJson, setJson, del } from './store.js';

const overrideKey = (lang, date) => `wikiseum:daily-override:${lang}:${date}`;

export async function currentRoute(lang) {
  const auto = dailyRoute(lang);
  const o = await getJson(overrideKey(auto.lang, auto.date));
  return o ? { ...auto, start: o.start, target: o.target, custom: true, auto: { start: auto.start, target: auto.target } }
    : { ...auto, custom: false, auto: { start: auto.start, target: auto.target } };
}
export async function setRoute(lang, start, target) {
  await setJson(overrideKey(lang, today()), { start, target }, 3 * 24 * 3600);
}
export async function resetRoute(lang) {
  await del(overrideKey(lang, today()));
}
