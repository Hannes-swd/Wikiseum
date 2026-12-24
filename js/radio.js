// Museumsradio: eigene Musik aus der MusicEngine, nach Stilen auf Sender verteilt.
// Jeder Sender spielt seine Stücke in zufälliger Reihenfolge endlos weiter.
import { t } from './i18n.js';

export const STATIONS = [
  { id: "lichthof", name: "Lichthof", n: 3, color: "#ff7a1a", c1: "#ffc247", c2: "#ff7a1a", mark: "<circle cx=\"12\" cy=\"12\" r=\"3.6\" fill=\"#fff\"/><g stroke=\"#fff\" stroke-width=\"2.1\" stroke-linecap=\"round\"><path d=\"M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M18.2 5.8l-1.5 1.5M7.3 16.7l-1.5 1.5\"/></g>" },
  { id: "nachtwache", name: "Nachtwache", n: 3, color: "#b14bff", c1: "#6a5cff", c2: "#b14bff", mark: "<path d=\"M19 15.3A7.8 7.8 0 0 1 8.7 5a8 8 0 1 0 10.3 10.3z\" fill=\"#fff\"/><path d=\"M16.4 4.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z\" fill=\"#fff\"/><circle cx=\"19.4\" cy=\"10.2\" r=\"0.9\" fill=\"#fff\"/>" },
  { id: "fussnote", name: "Fußnote", n: 3, color: "#0c7ea6", c1: "#19cfc0", c2: "#0c7ea6", mark: "<g stroke=\"#fff\" stroke-width=\"2.9\" stroke-linecap=\"round\"><path d=\"M12 4.6v8.2M8.4 6.7l7.2 4.1M15.6 6.7l-7.2 4.1\"/></g><circle cx=\"12\" cy=\"17.6\" r=\"1.6\" fill=\"#fff\"/>" },
  { id: "depot", name: "Depot", n: 3, color: "#7b2bff", c1: "#ff2d95", c2: "#7b2bff", mark: "<rect x=\"3.6\" y=\"13.2\" width=\"7.4\" height=\"7.2\" rx=\"1.6\" fill=\"#fff\"/><rect x=\"13\" y=\"13.2\" width=\"7.4\" height=\"7.2\" rx=\"1.6\" fill=\"#fff\" opacity=\".82\"/><rect x=\"8.3\" y=\"4.2\" width=\"7.4\" height=\"7.2\" rx=\"1.6\" fill=\"#fff\"/>" },
  { id: "tutti", name: "Tutti", n: 3, color: "#b5121b", c1: "#ff5247", c2: "#b5121b", mark: "<path d=\"M4 17.4h16l1.4-9.6-5.3 3.6L12 4.6 7.9 11.4 2.6 7.8z\" fill=\"#fff\"/><rect x=\"4\" y=\"18.7\" width=\"16\" height=\"2.4\" rx=\"1.2\" fill=\"#fff\"/>" },
  { id: "werkstatt", name: "Werkstatt", n: 3, color: "#17a06a", c1: "#9ee04a", c2: "#17a06a", mark: "<path d=\"M12 2.9l2.1 1.6 2.6-.4 1 2.4 2.4 1-.4 2.6L21.3 12l-1.6 2.1.4 2.6-2.4 1-1 2.4-2.6-.4L12 21.3l-2.1-1.6-2.6.4-1-2.4-2.4-1 .4-2.6L2.7 12l1.6-2.1-.4-2.6 2.4-1 1-2.4 2.6.4z\" fill=\"#fff\"/><circle cx=\"12\" cy=\"12\" r=\"3.3\" fill=\"#17a06a\"/>" },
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
