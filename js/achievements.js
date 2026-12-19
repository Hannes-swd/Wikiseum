// Erfolge: werden im Browser gespeichert. Wie man sie bekommt, sieht man erst danach.
import { getLang } from './i18n.js';

const KEY = 'wikiseum:achievements';
const STATS = 'wikiseum:stats';

// icon, Name und Beschreibung (erst nach dem Freischalten sichtbar)
const LIST = [
  { id: 'theme:backrooms', icon: '🟨', n: { de: 'Noclip', en: 'Noclip', fr: 'Noclip', es: 'Noclip', it: 'Noclip', nl: 'Noclip' },
    d: { de: 'Du bist in die Backrooms gefallen.', en: 'You fell into the Backrooms.', fr: 'Tu es tombé dans les Backrooms.', es: 'Caíste en los Backrooms.', it: 'Sei caduto nelle Backrooms.', nl: 'Je bent in de Backrooms gevallen.' } },
  { id: 'portal1', icon: '🌀', n: { de: 'Erster Schritt', en: 'First step', fr: 'Premier pas', es: 'Primer paso', it: 'Primo passo', nl: 'Eerste stap' },
    d: { de: 'Durch dein erstes Portal gegangen.', en: 'Went through your first portal.', fr: 'Premier portail franchi.', es: 'Cruzaste tu primer portal.', it: 'Hai attraversato il primo portale.', nl: 'Door je eerste portaal gegaan.' } },
  { id: 'wings10', icon: '🧭', n: { de: 'Wanderer', en: 'Wanderer', fr: 'Promeneur', es: 'Caminante', it: 'Viandante', nl: 'Zwerver' },
    d: { de: '10 verschiedene Flügel besucht.', en: 'Visited 10 different wings.', fr: '10 ailes différentes visitées.', es: 'Visitaste 10 alas distintas.', it: 'Visitate 10 ali diverse.', nl: '10 verschillende vleugels bezocht.' } },
  { id: 'wings50', icon: '🗺️', n: { de: 'Weltenbummler', en: 'Globetrotter', fr: 'Globe-trotteur', es: 'Trotamundos', it: 'Giramondo', nl: 'Wereldreiziger' },
    d: { de: '50 verschiedene Flügel besucht.', en: 'Visited 50 different wings.', fr: '50 ailes différentes visitées.', es: 'Visitaste 50 alas distintas.', it: 'Visitate 50 ali diverse.', nl: '50 verschillende vleugels bezocht.' } },
  { id: 'map', icon: '📐', n: { de: 'Kartograf', en: 'Cartographer', fr: 'Cartographe', es: 'Cartógrafo', it: 'Cartografo', nl: 'Cartograaf' },
    d: { de: 'Den Grundriss geöffnet.', en: 'Opened the floor plan.', fr: 'Plan ouvert.', es: 'Abriste el plano.', it: 'Hai aperto la pianta.', nl: 'De plattegrond geopend.' } },
  { id: 'jump50', icon: '🦘', n: { de: 'Flummi', en: 'Bouncy', fr: 'Rebondissant', es: 'Saltarín', it: 'Molla', nl: 'Stuiterbal' },
    d: { de: '50-mal gesprungen.', en: 'Jumped 50 times.', fr: 'Sauté 50 fois.', es: 'Saltaste 50 veces.', it: 'Saltato 50 volte.', nl: '50 keer gesprongen.' } },
  { id: 'meet', icon: '👋', n: { de: 'Nicht allein', en: 'Not alone', fr: 'Pas seul', es: 'No estás solo', it: 'Non da solo', nl: 'Niet alleen' },
    d: { de: 'Einen anderen Besucher getroffen.', en: 'Met another visitor.', fr: 'Rencontré un autre visiteur.', es: 'Conociste a otro visitante.', it: 'Hai incontrato un altro visitatore.', nl: 'Een andere bezoeker ontmoet.' } },
  { id: 'chat', icon: '💬', n: { de: 'Hallo?', en: 'Hello?', fr: 'Allô ?', es: '¿Hola?', it: 'Ciao?', nl: 'Hallo?' },
    d: { de: 'Deine erste Chat-Nachricht.', en: 'Your first chat message.', fr: 'Ton premier message.', es: 'Tu primer mensaje.', it: 'Il tuo primo messaggio.', nl: 'Je eerste chatbericht.' } },
  { id: 'race', icon: '🏁', n: { de: 'Im Ziel', en: 'Finish line', fr: 'Arrivée', es: 'Meta', it: 'Traguardo', nl: 'Finish' },
    d: { de: 'Einen Wettlauf beendet.', en: 'Finished a race.', fr: 'Course terminée.', es: 'Terminaste una carrera.', it: 'Gara completata.', nl: 'Een wedstrijd uitgelopen.' } },
  { id: 'daily', icon: '📅', n: { de: 'Tagwerk', en: 'Daily grind', fr: 'Tâche du jour', es: 'Tarea diaria', it: 'Lavoro del giorno', nl: 'Dagtaak' },
    d: { de: 'Den Tages-Speedrun geschafft.', en: 'Completed the daily speedrun.', fr: 'Speedrun du jour réussi.', es: 'Completaste el speedrun del día.', it: 'Speedrun del giorno completato.', nl: 'De dagelijkse speedrun gehaald.' } },
  { id: 'fast', icon: '⚡', n: { de: 'Blitz', en: 'Lightning', fr: 'Éclair', es: 'Relámpago', it: 'Fulmine', nl: 'Bliksem' },
    d: { de: 'Einen Wettlauf in unter 2 Minuten beendet.', en: 'Finished a race in under 2 minutes.', fr: 'Course finie en moins de 2 minutes.', es: 'Carrera en menos de 2 minutos.', it: 'Gara in meno di 2 minuti.', nl: 'Wedstrijd in minder dan 2 minuten.' } },
  { id: 'win', icon: '🏆', n: { de: 'Erster Platz', en: 'First place', fr: 'Première place', es: 'Primer puesto', it: 'Primo posto', nl: 'Eerste plaats' },
    d: { de: 'Ein Rennen gegen Freunde gewonnen.', en: 'Won a race against friends.', fr: 'Course gagnée contre des amis.', es: 'Ganaste a tus amigos.', it: 'Hai battuto gli amici.', nl: 'Van vrienden gewonnen.' } },
];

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
    toast(`${a.icon}  ${ui('got')}: ${pick(a.n)}`);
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
    document.getElementById('ach-btn').title = ui('title');
    document.getElementById('ach-btn').setAttribute('aria-label', ui('title'));
    // Freigeschaltete zuerst (neueste oben), danach verdeckte Plätze ohne Hinweis
    const open = LIST.filter((a) => got[a.id]).sort((a, b) => got[b.id] - got[a.id]);
    const locked = LIST.length - open.length;
    list.innerHTML = open.map((a) => `<li><span class="ach-ic">${a.icon}</span><span><b>${pick(a.n)}</b><small>${pick(a.d)}</small></span></li>`).join('')
      + Array.from({ length: locked }, () => `<li class="locked"><span class="ach-ic">?</span><span><b>???</b><small>${ui('hidden')}</small></span></li>`).join('');
  }

  const btn = document.getElementById('ach-btn');
  const panel = document.getElementById('ach-panel');
  btn.addEventListener('click', (e) => { e.stopPropagation(); render(); panel.classList.toggle('hidden'); });
  document.getElementById('ach-close').addEventListener('click', () => panel.classList.add('hidden'));
  document.addEventListener('click', (e) => { if (!panel.contains(e.target) && e.target !== btn) panel.classList.add('hidden'); });
  render();

  return { unlock, count, visit, render, has: (id) => !!got[id] };
}
