// Museumsradio: eigene Musik aus der MusicEngine, nach Stilen auf Sender verteilt.
// Jeder Sender spielt seine Stücke in zufälliger Reihenfolge endlos weiter.
import { t } from './i18n.js';

export const STATIONS = [
  { id: "lichthof", name: "Lichthof", n: 3, color: "#ff7a1a" },
  { id: "nachtwache", name: "Nachtwache", n: 3, color: "#b14bff" },
  { id: "fussnote", name: "Fußnote", n: 3, color: "#0c7ea6" },
  { id: "depot", name: "Depot", n: 3, color: "#7b2bff" },
  { id: "tutti", name: "Tutti", n: 3, color: "#b5121b" },
  { id: "werkstatt", name: "Werkstatt", n: 3, color: "#17a06a" },
];

const KEY_ST = 'wikiseum:radio', KEY_VOL = 'wikiseum:radiovol', KEY_ON = 'wikiseum:radioon';
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* abgelehnt */ } };

export function createRadio({ onChange } = {}) {
  const el = new Audio();
  el.preload = 'none';
  el.crossOrigin = 'anonymous';

  let station = STATIONS.find((s) => s.id === read(KEY_ST, 'lichthof')) || STATIONS[0];
  let volume = Math.min(1, Math.max(0, parseFloat(read(KEY_VOL, '0.35')) || 0));
  let on = read(KEY_ON, '1') === '1';
  let queue = [];
  let started = false;          // erst nach einem Klick des Besuchers darf Ton laufen
  el.volume = volume;

  const shuffle = () => {
    const list = Array.from({ length: station.n }, (_, i) => `audio/${station.id}-${i + 1}.m4a`);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    queue = list;
  };

  function playNext() {
    if (!queue.length) shuffle();
    el.src = queue.shift();
    // nur hörbar machen, wenn das Radio an ist – sonst bleibt es auf Pause
    if (on && started) el.play().catch(() => { /* Browser erlaubt Ton erst nach einem Klick */ });
    else el.pause();
    onChange?.(info());
  }
  el.addEventListener('ended', playNext);
  el.addEventListener('error', () => { if (on && started) setTimeout(playNext, 1500); });

  function apply() {
    if (on && started) { if (!el.src) playNext(); else if (el.paused) el.play().catch(() => {}); }
    else el.pause();
    onChange?.(info());
  }
  // active = läuft gerade wirklich (an UND der Besucher hat schon geklickt bzw. ein Museum betreten)
  const info = () => ({ on, active: on && started, station, volume, playing: !el.paused, index: STATIONS.indexOf(station), track: el.src ? decodeURIComponent(el.src.split('/').pop()) : '' });

  return {
    info,
    stations: STATIONS,
    // beim ersten Klick/Betreten: ab jetzt darf Ton laufen
    start() { if (started) return; started = true; apply(); },
    setStation(id) {
      started = true;
      const s = STATIONS.find((x) => x.id === id);
      if (!s || s === station) return;
      station = s; write(KEY_ST, id);
      queue = [];
      if (!on) { on = true; write(KEY_ON, '1'); }
      // ohne Pause weiterhören: der neue Sender legt sofort mit dem nächsten Stück los
      if (started) playNext(); else { el.pause(); onChange?.(info()); }
    },
    // Überspringen heißt: weiterhören. Steht das Radio auf Pause, läuft es wieder an.
    next() { started = true; if (!on) { on = true; write(KEY_ON, '1'); } playNext(); },
    // Sender weiterdrehen (Mausrad, Pfeile)
    turn(step) {
      const i = STATIONS.indexOf(station);
      this.setStation(STATIONS[(i + step + STATIONS.length) % STATIONS.length].id);
    },
    setOn(v) { if (v) started = true; on = !!v; write(KEY_ON, on ? '1' : '0'); apply(); },
    // Knopf: läuft gerade etwas? Dann Pause, sonst los.
    toggle() { this.setOn(!(on && started)); },
    setVolume(v) { volume = Math.min(1, Math.max(0, v)); el.volume = volume; write(KEY_VOL, String(volume)); onChange?.(info()); },
    // Beim Lesen oder im Menü etwas leiser
    duck(q) { el.volume = volume * (q ? 0.45 : 1); },
    label: (s) => `${s.name} · ${t('radio.' + s.id)}`,
  };
}
