// Erfolge: werden im Browser gespeichert. Wie man sie bekommt, sieht man erst danach.
import { getLang } from './i18n.js';

const KEY = 'wikiseum:achievements';
const STATS = 'wikiseum:stats';

// icon, Name und Beschreibung (erst nach dem Freischalten sichtbar)
const LIST = [
  { id: 'theme:backrooms', n: { de: 'Noclip', en: 'Noclip', fr: 'Noclip', es: 'Noclip', it: 'Noclip', nl: 'Noclip' },
    d: { de: 'Du bist in die Backrooms gefallen.', en: 'You fell into the Backrooms.', fr: 'Tu es tombé dans les Backrooms.', es: 'Caíste en los Backrooms.', it: 'Sei caduto nelle Backrooms.', nl: 'Je bent in de Backrooms gevallen.' } },
  { id: 'theme:hogwarts', n: {"de":"Zauberschüler","en":"Wizard pupil","fr":"Apprenti sorcier","es":"Aprendiz de mago","it":"Apprendista mago","nl":"Tovenaarsleerling"},
    d: {"de":"Die Gänge von Hogwarts betreten.","en":"Walked the halls of Hogwarts.","fr":"Entré dans les couloirs de Poudlard.","es":"Entraste en los pasillos de Hogwarts.","it":"Sei entrato nei corridoi di Hogwarts.","nl":"De gangen van Zweinstein betreden."} },
  { id: 'theme:minecraft', n: {"de":"Blockweise","en":"Block by block","fr":"Bloc par bloc","es":"Bloque a bloque","it":"Blocco per blocco","nl":"Blok voor blok"},
    d: {"de":"Eine Welt aus Würfeln besucht.","en":"Visited a world made of cubes.","fr":"Visité un monde de cubes.","es":"Visitaste un mundo de cubos.","it":"Hai visitato un mondo di cubi.","nl":"Een wereld van kubussen bezocht."} },
  { id: 'theme:rainforest', n: {"de":"Dschungelpfad","en":"Jungle path","fr":"Sentier de jungle","es":"Senda de la selva","it":"Sentiero nella giungla","nl":"Junglepad"},
    d: {"de":"Im Regenwald gestanden.","en":"Stood in the rainforest.","fr":"Dans la forêt tropicale.","es":"Estuviste en la selva.","it":"Sei stato nella foresta pluviale.","nl":"In het regenwoud gestaan."} },
  { id: 'theme:monalisa', n: {"de":"Das Lächeln","en":"The smile","fr":"Le sourire","es":"La sonrisa","it":"Il sorriso","nl":"De glimlach"},
    d: {"de":"Der Mona Lisa begegnet.","en":"Met the Mona Lisa.","fr":"Rencontré la Joconde.","es":"Conociste a la Mona Lisa.","it":"Hai incontrato la Gioconda.","nl":"De Mona Lisa ontmoet."} },
  { id: 'theme:area51', n: {"de":"Zutritt verboten","en":"Restricted area","fr":"Zone interdite","es":"Zona restringida","it":"Zona riservata","nl":"Verboden terrein"},
    d: {"de":"In Area 51 eingedrungen.","en":"Got into Area 51.","fr":"Entré dans la zone 51.","es":"Entraste en el Área 51.","it":"Sei entrato nell’Area 51.","nl":"Area 51 binnengedrongen."} },
  { id: 'theme:museum', n: {"de":"Museum im Museum","en":"Museum in a museum","fr":"Musée dans le musée","es":"Museo en el museo","it":"Museo nel museo","nl":"Museum in het museum"},
    d: {"de":"Das Museum über Museen gefunden.","en":"Found the museum about museums.","fr":"Trouvé le musée des musées.","es":"Encontraste el museo de los museos.","it":"Hai trovato il museo dei musei.","nl":"Het museum over musea gevonden."} },
  { id: 'theme:chess', n: {"de":"Zugzwang","en":"Zugzwang","fr":"Zugzwang","es":"Zugzwang","it":"Zugzwang","nl":"Zugzwang"},
    d: {"de":"Auf dem Schachbrett gelaufen.","en":"Walked on the chessboard.","fr":"Marché sur l’échiquier.","es":"Caminaste sobre el tablero.","it":"Hai camminato sulla scacchiera.","nl":"Over het schaakbord gelopen."} },
  { id: 'theme:chernobyl', n: {"de":"Strahlendosis","en":"Radiation dose","fr":"Dose de radiation","es":"Dosis de radiación","it":"Dose di radiazioni","nl":"Stralingsdosis"},
    d: {"de":"Durch Tschernobyl gegangen.","en":"Walked through Chernobyl.","fr":"Traversé Tchernobyl.","es":"Recorriste Chernóbil.","it":"Hai attraversato Černobyl’.","nl":"Door Tsjernobyl gelopen."} },
  { id: 'theme:pyramids', n: {"de":"Grabkammer","en":"Burial chamber","fr":"Chambre funéraire","es":"Cámara funeraria","it":"Camera funeraria","nl":"Grafkamer"},
    d: {"de":"Die Pyramiden von innen gesehen.","en":"Saw the pyramids from inside.","fr":"Vu les pyramides de l’intérieur.","es":"Viste las pirámides por dentro.","it":"Hai visto le piramidi da dentro.","nl":"De piramides van binnen gezien."} },
  { id: 'theme:matrix', n: {"de":"Rote Pille","en":"Red pill","fr":"Pilule rouge","es":"Pastilla roja","it":"Pillola rossa","nl":"Rode pil"},
    d: {"de":"In der Matrix gewesen.","en":"Entered the Matrix.","fr":"Entré dans la Matrice.","es":"Entraste en Matrix.","it":"Sei entrato in Matrix.","nl":"In de Matrix geweest."} },
  { id: 'theme:sun', n: {"de":"Zu nah dran","en":"Too close","fr":"Trop près","es":"Demasiado cerca","it":"Troppo vicino","nl":"Te dichtbij"},
    d: {"de":"Die Sonne betreten.","en":"Stepped into the Sun.","fr":"Entré dans le Soleil.","es":"Entraste en el Sol.","it":"Sei entrato nel Sole.","nl":"De zon betreden."} },
  { id: 'portal1', n: { de: 'Erster Schritt', en: 'First step', fr: 'Premier pas', es: 'Primer paso', it: 'Primo passo', nl: 'Eerste stap' },
    d: { de: 'Durch dein erstes Portal gegangen.', en: 'Went through your first portal.', fr: 'Premier portail franchi.', es: 'Cruzaste tu primer portal.', it: 'Hai attraversato il primo portale.', nl: 'Door je eerste portaal gegaan.' } },
  { id: 'wings10', n: { de: 'Wanderer', en: 'Wanderer', fr: 'Promeneur', es: 'Caminante', it: 'Viandante', nl: 'Zwerver' },
    d: { de: '10 verschiedene Flügel besucht.', en: 'Visited 10 different wings.', fr: '10 ailes différentes visitées.', es: 'Visitaste 10 alas distintas.', it: 'Visitate 10 ali diverse.', nl: '10 verschillende vleugels bezocht.' } },
  { id: 'wings50', n: { de: 'Weltenbummler', en: 'Globetrotter', fr: 'Globe-trotteur', es: 'Trotamundos', it: 'Giramondo', nl: 'Wereldreiziger' },
    d: { de: '50 verschiedene Flügel besucht.', en: 'Visited 50 different wings.', fr: '50 ailes différentes visitées.', es: 'Visitaste 50 alas distintas.', it: 'Visitate 50 ali diverse.', nl: '50 verschillende vleugels bezocht.' } },
  { id: 'map', n: { de: 'Kartograf', en: 'Cartographer', fr: 'Cartographe', es: 'Cartógrafo', it: 'Cartografo', nl: 'Cartograaf' },
    d: { de: 'Den Grundriss geöffnet.', en: 'Opened the floor plan.', fr: 'Plan ouvert.', es: 'Abriste el plano.', it: 'Hai aperto la pianta.', nl: 'De plattegrond geopend.' } },
  { id: 'jump50', n: { de: 'Flummi', en: 'Bouncy', fr: 'Rebondissant', es: 'Saltarín', it: 'Molla', nl: 'Stuiterbal' },
    d: { de: '50-mal gesprungen.', en: 'Jumped 50 times.', fr: 'Sauté 50 fois.', es: 'Saltaste 50 veces.', it: 'Saltato 50 volte.', nl: '50 keer gesprongen.' } },
  { id: 'meet', n: { de: 'Nicht allein', en: 'Not alone', fr: 'Pas seul', es: 'No estás solo', it: 'Non da solo', nl: 'Niet alleen' },
    d: { de: 'Einen anderen Besucher getroffen.', en: 'Met another visitor.', fr: 'Rencontré un autre visiteur.', es: 'Conociste a otro visitante.', it: 'Hai incontrato un altro visitatore.', nl: 'Een andere bezoeker ontmoet.' } },
  { id: 'chat', n: { de: 'Hallo?', en: 'Hello?', fr: 'Allô ?', es: '¿Hola?', it: 'Ciao?', nl: 'Hallo?' },
    d: { de: 'Deine erste Chat-Nachricht.', en: 'Your first chat message.', fr: 'Ton premier message.', es: 'Tu primer mensaje.', it: 'Il tuo primo messaggio.', nl: 'Je eerste chatbericht.' } },
  { id: 'race', n: { de: 'Im Ziel', en: 'Finish line', fr: 'Arrivée', es: 'Meta', it: 'Traguardo', nl: 'Finish' },
    d: { de: 'Einen Wettlauf beendet.', en: 'Finished a race.', fr: 'Course terminée.', es: 'Terminaste una carrera.', it: 'Gara completata.', nl: 'Een wedstrijd uitgelopen.' } },
  { id: 'daily', n: { de: 'Tagwerk', en: 'Daily grind', fr: 'Tâche du jour', es: 'Tarea diaria', it: 'Lavoro del giorno', nl: 'Dagtaak' },
    d: { de: 'Den Tages-Speedrun geschafft.', en: 'Completed the daily speedrun.', fr: 'Speedrun du jour réussi.', es: 'Completaste el speedrun del día.', it: 'Speedrun del giorno completato.', nl: 'De dagelijkse speedrun gehaald.' } },
  { id: 'fast', n: { de: 'Blitz', en: 'Lightning', fr: 'Éclair', es: 'Relámpago', it: 'Fulmine', nl: 'Bliksem' },
    d: { de: 'Einen Wettlauf in unter 2 Minuten beendet.', en: 'Finished a race in under 2 minutes.', fr: 'Course finie en moins de 2 minutes.', es: 'Carrera en menos de 2 minutos.', it: 'Gara in meno di 2 minuti.', nl: 'Wedstrijd in minder dan 2 minuten.' } },
  { id: 'win', n: { de: 'Erster Platz', en: 'First place', fr: 'Première place', es: 'Primer puesto', it: 'Primo posto', nl: 'Eerste plaats' },
    d: { de: 'Ein Rennen gegen Freunde gewonnen.', en: 'Won a race against friends.', fr: 'Course gagnée contre des amis.', es: 'Ganaste a tus amigos.', it: 'Hai battuto gli amici.', nl: 'Van vrienden gewonnen.' } },
];

// Eigene Linien-Symbole statt Emojis
const ICONS = {
 "theme:backrooms": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"1\"/><path d=\"M3 9h18M8 4v5M16 4v5M9 20v-6h6v6\"/>",
 "theme:hogwarts": "<path d=\"M5 20V10l2-3 2 3v10M15 20V10l2-3 2 3v10M9 13h6M9 20h6M11 20v-3a1 1 0 0 1 2 0v3\"/>",
 "theme:minecraft": "<path d=\"M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5M12 12v9\"/>",
 "theme:rainforest": "<path d=\"M12 21V11M12 11c-4 0-7-3-7-7 4 0 7 3 7 7zM12 15c4 0 7-3 7-7-4 0-7 3-7 7z\"/>",
 "theme:monalisa": "<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"1\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/><path d=\"M7 21c0-4 2.5-6 5-6s5 2 5 6\"/>",
 "theme:area51": "<ellipse cx=\"12\" cy=\"12\" rx=\"9\" ry=\"3\"/><path d=\"M7.5 10.5C8 7.5 10 6 12 6s4 1.5 4.5 4.5M8 17l-1.5 3M16 17l1.5 3M12 15v5\"/>",
 "theme:museum": "<path d=\"M3 9l9-5 9 5M4 9h16M6 9v8M10 9v8M14 9v8M18 9v8M3 20h18M4 17h16\"/>",
 "theme:chess": "<path d=\"M9 20h6M8 17h8l-1-4H9zM10 13l-1-5h6l-1 5M12 8V4M10 5h4\"/>",
 "theme:chernobyl": "<circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M12 10L8.5 4a8 8 0 0 1 7 0zM13.7 13l6.8-.3a8 8 0 0 1-3.5 6zM10.3 13L7 19a8 8 0 0 1-3.5-6z\"/>",
 "theme:pyramids": "<path d=\"M2 20h20M4 20L11 6l7 14M11 6l4 8 2-2 4 8\"/>",
 "theme:matrix": "<path d=\"M6 3v6M6 12v2M10 6v8M10 17v4M14 3v4M14 10v9M18 5v5M18 13v7\"/>",
 "theme:sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1\"/>",
 "portal1": "<path d=\"M6 21V11a6 6 0 0 1 12 0v10M4 21h16\"/><path d=\"M12 10a2 2 0 1 1-2 2\"/>",
 "wings10": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15.5 8.5l-2 5-5 2 2-5z\"/>",
 "wings50": "<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14\"/>",
 "map": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"1\"/><path d=\"M4 11h7v9M11 11V4M15 11h5\"/>",
 "jump50": "<path d=\"M4 20h16M12 16V4M8 8l4-4 4 4\"/>",
 "meet": "<circle cx=\"8\" cy=\"8\" r=\"3\"/><circle cx=\"16\" cy=\"8\" r=\"3\"/><path d=\"M3 20c0-3 2-5 5-5s5 2 5 5M11 20c0-3 2-5 5-5s5 2 5 5\"/>",
 "chat": "<path d=\"M4 5h16v11H9l-5 4z\"/>",
 "race": "<path d=\"M5 21V4M5 4h12l-2 4 2 4H5\"/>",
 "daily": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"1\"/><path d=\"M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4\"/>",
 "fast": "<path d=\"M13 2L5 13h6l-1 9 8-11h-6z\"/>",
 "win": "<path d=\"M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9 20l1-3h4l1 3\"/>"
};
const svg = (id) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id] || ''}</svg>`;

const UI = {
  de: { title: 'Erfolge', of: '{n} von {m}', hidden: 'Noch nicht entdeckt', got: 'Erfolg freigeschaltet' },
  en: { title: 'Achievements', of: '{n} of {m}', hidden: 'Not discovered yet', got: 'Achievement unlocked' },
  fr: { title: 'Succès', of: '{n} sur {m}', hidden: 'Pas encore découvert', got: 'Succès débloqué' },
  es: { title: 'Logros', of: '{n} de {m}', hidden: 'Aún sin descubrir', got: 'Logro desbloqueado' },
  it: { title: 'Obiettivi', of: '{n} di {m}', hidden: 'Non ancora scoperto', got: 'Obiettivo sbloccato' },
  nl: { title: 'Prestaties', of: '{n} van {m}', hidden: 'Nog niet ontdekt', got: 'Prestatie ontgrendeld' },
};
const ui = (k, v = {}) => (UI[getLang()] || UI.en)[k].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const pick = (o) => o[getLang()] || o.en;
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

export function createAchievements({ toast }) {
  const got = load(KEY);
  const stats = load(STATS);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(got)); localStorage.setItem(STATS, JSON.stringify(stats)); } catch { /* voll */ } };

  function unlock(id) {
    const a = LIST.find((x) => x.id === id);
    if (!a || got[id]) return;
    got[id] = Date.now();
    save();
    toast(`${ui('got')}: ${pick(a.n)}`);
    render();
  }
  // Zähler, z. B. Sprünge oder besuchte Flügel
  function count(name, by = 1) { stats[name] = (stats[name] || 0) + by; save(); return stats[name]; }
  function visit(lang, title) {
    const set = new Set(stats.wings || []);
    set.add(lang + ':' + title);
    stats.wings = [...set].slice(-500);
    save();
    if (set.size >= 10) unlock('wings10');
    if (set.size >= 50) unlock('wings50');
  }

  function render() {
    const list = document.getElementById('ach-list');
    if (!list) return;
    const n = LIST.filter((a) => got[a.id]).length;
    document.getElementById('ach-title').textContent = ui('title');
    document.getElementById('ach-count').textContent = ui('of', { n, m: LIST.length });
    document.getElementById('ach-fill').style.width = (n / LIST.length * 100).toFixed(1) + '%';
    document.getElementById('ach-btn').title = ui('title');
    document.getElementById('ach-btn').setAttribute('aria-label', ui('title'));
    // Freigeschaltete zuerst (neueste oben), danach verdeckte Plätze ohne Hinweis
    const open = LIST.filter((a) => got[a.id]).sort((a, b) => got[b.id] - got[a.id]);
    const locked = LIST.length - open.length;
    const day = (ms) => new Date(ms).toLocaleDateString(getLang(), { day: 'numeric', month: 'short' });
    list.innerHTML = open.map((a) => `<li><span class="ach-ic">${svg(a.id)}</span><span><b>${pick(a.n)}</b><small>${pick(a.d)}</small></span>${got[a.id] > 1e12 ? `<time>${day(got[a.id])}</time>` : ''}</li>`).join('')
      + Array.from({ length: locked }, () => `<li class="locked"><span class="ach-ic">?</span><span><b>???</b><small>${ui('hidden')}</small></span></li>`).join('');
  }

  // Pokal-Knopf: Erfolge als eigene Ansicht in der linken Spalte
  const btn = document.getElementById('ach-btn');
  btn.addEventListener('click', () => {
    render();
    const view = document.getElementById('view-ach');
    const open = !view.classList.contains('hidden');
    document.querySelectorAll('.start-panel .view').forEach((v) => v.classList.toggle('hidden', open ? v.id !== 'view-home' : v.id !== 'view-ach'));
    btn.classList.toggle('on', !open);
    document.querySelector('.start-panel').scrollTop = 0;
  });
  document.querySelectorAll('[data-home]').forEach((b) => b.addEventListener('click', () => btn.classList.remove('on')));
  render();

  return { unlock, count, visit, render, has: (id) => !!got[id] };
}
