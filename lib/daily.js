// Tages-Speedrun: jeden Tag dieselbe Strecke für alle. Gezogen wird aus einer englischen Liste;
// für die anderen Sprachen wird die Strecke über die Sprachlinks von Wikipedia übersetzt.
const POOL = {
  en: ['Eiffel Tower', 'Black hole', 'Roman Empire', 'Cat', 'Moon', 'Paris', 'World War I', 'Mona Lisa',
    'Albert Einstein', 'Volcano', 'Dinosaur', 'International Space Station', 'Tokyo', 'Wolfgang Amadeus Mozart',
    'Leonardo da Vinci', 'Titanic', 'Olympic Games', 'Coffee', 'Chess', 'Beer', 'Association football', 'Penguin', 'Bee',
    'Napoleon', 'Mount Everest', 'Amazon River', 'Sahara', 'Antarctica', 'Electricity', 'Internet', 'Printing press',
    'Steam engine', 'Middle Ages', 'Vikings', 'Great Pyramid of Giza', 'Great Wall of China', 'Venice', 'Chocolate',
    'Shark', 'Elephant', 'Guitar', 'Photosynthesis', 'Photography', 'Rail transport', 'Mars', 'Sun', 'Potato',
    'Bread', 'Pizza', 'Berlin Wall', 'Johann Wolfgang von Goethe', 'Marie Curie', 'Charles Darwin', 'Egypt', 'Iceland'],
};

// Datum in deutscher Zeit: der neue Lauf beginnt um Mitternacht
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
}

function hash(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Strecke des Tages (englische Titel)
export function dailyRoute(date = today()) {
  const list = POOL.en;
  const n = list.length;
  const a = hash(`wikiseum|${date}|a`) % n;
  let b = hash(`wikiseum|${date}|b`) % (n - 1);
  if (b >= a) b++;
  return { date, start: list[a], target: list[b] };
}
