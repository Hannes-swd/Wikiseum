// Tages-Speedrun: jeden Tag dieselbe Strecke für alle, aus einer festen Liste gezogen.
const POOL = {
  de: ['Eiffelturm', 'Schwarzes Loch', 'Römisches Reich', 'Hauskatze', 'Mond', 'Paris', 'Erster Weltkrieg', 'Mona Lisa',
    'Albert Einstein', 'Vulkan', 'Dinosaurier', 'Internationale Raumstation', 'Tokio', 'Wolfgang Amadeus Mozart',
    'Leonardo da Vinci', 'Titanic', 'Olympische Spiele', 'Kaffee', 'Schach', 'Bier', 'Fußball', 'Pinguine', 'Bienen',
    'Napoleon Bonaparte', 'Mount Everest', 'Amazonas', 'Sahara', 'Antarktika', 'Elektrizität', 'Internet', 'Buchdruck',
    'Dampfmaschine', 'Mittelalter', 'Wikinger', 'Pyramiden von Gizeh', 'Chinesische Mauer', 'Venedig', 'Schokolade',
    'Haie', 'Elefanten', 'Gitarre', 'Photosynthese', 'Fotografie', 'Eisenbahn', 'Mars (Planet)', 'Sonne', 'Kartoffel',
    'Brot', 'Pizza', 'Berliner Mauer', 'Johann Wolfgang von Goethe', 'Marie Curie', 'Charles Darwin', 'Ägypten', 'Island'],
  en: ['Eiffel Tower', 'Black hole', 'Roman Empire', 'Cat', 'Moon', 'Paris', 'World War I', 'Mona Lisa',
    'Albert Einstein', 'Volcano', 'Dinosaur', 'International Space Station', 'Tokyo', 'Wolfgang Amadeus Mozart',
    'Leonardo da Vinci', 'Titanic', 'Olympic Games', 'Coffee', 'Chess', 'Beer', 'Association football', 'Penguin', 'Bee',
    'Napoleon', 'Mount Everest', 'Amazon River', 'Sahara', 'Antarctica', 'Electricity', 'Internet', 'Printing press',
    'Steam engine', 'Middle Ages', 'Vikings', 'Great Pyramid of Giza', 'Great Wall of China', 'Venice', 'Chocolate',
    'Shark', 'Elephant', 'Guitar', 'Photosynthesis', 'Photography', 'Rail transport', 'Mars', 'Sun', 'Potato',
    'Bread', 'Pizza', 'Berlin Wall', 'Johann Wolfgang von Goethe', 'Marie Curie', 'Charles Darwin', 'Egypt', 'Iceland'],
};
export const DAILY_LANGS = Object.keys(POOL);

// Datum in deutscher Zeit: der neue Lauf beginnt um Mitternacht
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
}

function hash(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function dailyRoute(lang, date = today()) {
  const list = POOL[lang] || POOL.en;
  const n = list.length;
  const a = hash(`wikiseum|${date}|a`) % n;
  let b = hash(`wikiseum|${date}|b`) % (n - 1);
  if (b >= a) b++;
  return { date, lang: POOL[lang] ? lang : 'en', start: list[a], target: list[b] };
}
