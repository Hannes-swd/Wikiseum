// Einwilligung zur Speicherung im Browser.
// Abgelehnt: Das Wikiseum speichert nichts dauerhaft (Name, Erfolge, Einführung …).
// Die Ablehnung selbst merkt sich nur dieser Tab (sessionStorage), damit der Hinweis nicht ständig kommt.
// Muss als erstes Modul geladen werden, damit alle anderen Module schon die Sperre sehen.
const KEY = 'wikiseum:cookies';
const PREFIX = 'wikiseum'; // alle Schlüssel: wikiseum:… und wikiseum.…

export function consent() {
  try {
    if (sessionStorage.getItem(KEY) === 'no') return 'no';
    const v = localStorage.getItem(KEY);
    return v === '1' || v === 'yes' ? 'yes' : null;
  } catch { return 'no'; }
}

const realSet = Storage.prototype.setItem;
function block() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch { /* ignorieren */ }
  // Schreiben in localStorage für das Wikiseum abschalten; sessionStorage (nur dieser Tab) bleibt erlaubt
  Storage.prototype.setItem = function (k, v) {
    if (this === window.localStorage && String(k).startsWith(PREFIX)) return;
    return realSet.call(this, k, v);
  };
}

export function accept() {
  Storage.prototype.setItem = realSet;
  try { sessionStorage.removeItem(KEY); localStorage.setItem(KEY, 'yes'); } catch { /* privater Modus */ }
}

export function decline() {
  try { sessionStorage.setItem(KEY, 'no'); } catch { /* privater Modus */ }
  block();
}

// Beim Laden: in diesem Tab abgelehnt → nichts speichern
if (consent() === 'no') block();
