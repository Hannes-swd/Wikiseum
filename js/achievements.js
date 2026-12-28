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

const badge = (id) => `<img src="badges/${id.replace(':', '-')}.svg?v=3" alt="" width="42" height="42" draggable="false">`;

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
    list.innerHTML = open.map((a) => `<li><span class="ach-ic">${badge(a.id)}</span><span><b>${pick(a.n)}</b><small>${pick(a.d)}</small></span>${got[a.id] > 1e12 ? `<time>${day(got[a.id])}</time>` : ''}</li>`).join('')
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
